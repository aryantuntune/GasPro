import prisma from '../config/prisma'
import { createError } from '../middleware/errorHandler'
import { randomUUID } from 'crypto'
import { parse } from 'csv-parse/sync'

// ============================================================================
// Type Definitions
// ============================================================================

export interface ImportJob {
  id: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  companyCode: number
  branchCode: number
  totalRecords: number
  recordsProcessed: number
  successCount: number
  errorCount: number
  updatedCount: number
  areasCreated: number
  errors: string[]
  createdAt: Date
  updatedAt: Date
  startedAt?: Date
  completedAt?: Date
}

export interface ColumnMapping {
  [csvColumn: string]: string | null // Maps CSV column name to DB field name (null = ignore)
}

export interface PreviewRow {
  rowNumber: number
  data: Record<string, any>
  warnings: string[]
}

// In-memory job storage (in production, use Redis or database)
const importJobs = new Map<string, ImportJob>()

// ============================================================================
// Main Service Class
// ============================================================================

export class ConsumerImportService {

  /**
   * Step 1: Analyze CSV headers to understand file structure
   */
  async analyzeHeaders(file: Express.Multer.File): Promise<{
    headers: string[]
    suggestedMapping: ColumnMapping
  }> {
    this.validateFile(file)

    try {
      const content = file.buffer.toString('utf-8')
      const rows = parse(content, {
        columns: false,
        bom: true,
        to: 1,
        skip_empty_lines: true,
        trim: true
      }) as string[][]

      const headers = rows[0]?.map(header => header.trim()) || []

      if (!headers.length) {
        throw createError('CSV file header row is empty', 400)
      }

      // Smart mapping based on CSV column names
      const suggestedMapping = this.generateSmartMapping(headers)

      return { headers, suggestedMapping }
    } catch (error: any) {
      if (error.code) throw error
      throw createError(`Failed to parse CSV headers: ${error.message}`, 400)
    }
  }

  /**
   * Step 2: Preview import data with user's column mapping
   */
  async previewImport(
    companyCode: number,
    branchCode: number,
    file: Express.Multer.File,
    mapping: ColumnMapping,
    options: { limit?: number } = {}
  ): Promise<{
    totalRows: number
    previewData: PreviewRow[]
    existingAreas: string[]
    newAreas: string[]
  }> {
    this.validateFile(file)

    const limit = options.limit || 100
    const rows = this.parseCSVRows(file.buffer, { limit: limit + 1 })

    if (!rows.length) {
      throw createError('CSV file contains no data rows', 400)
    }

    // Get existing areas
    const existingAreas = await this.getExistingAreas(companyCode, branchCode)

    // Analyze which areas will be created
    const allAreas = new Set<string>()
    const newAreas = new Set<string>()

    rows.forEach(row => {
      const areaColumn = Object.keys(mapping).find(k => mapping[k] === 'Area')
      if (areaColumn && row[areaColumn]) {
        const areaName = row[areaColumn].trim()
        if (areaName) {
          allAreas.add(areaName)
          if (!existingAreas.includes(areaName)) {
            newAreas.add(areaName)
          }
        }
      }
    })

    // Process preview rows
    const previewRows = rows.slice(0, limit).map((row, index) => {
      return this.processPreviewRow(row, index + 2, mapping, existingAreas)
    })

    return {
      totalRows: rows.length,
      previewData: previewRows,
      existingAreas: Array.from(existingAreas),
      newAreas: Array.from(newAreas)
    }
  }

  /**
   * Step 3: Start async import process
   */
  async startImport(
    companyCode: number,
    branchCode: number,
    userId: string,
    file: Express.Multer.File,
    mapping: ColumnMapping,
    options: { batchSize?: number } = {}
  ): Promise<{ jobId: string }> {
    this.validateFile(file)

    const rows = this.parseCSVRows(file.buffer)
    if (!rows.length) {
      throw createError('CSV file contains no data rows', 400)
    }

    // Create import job
    const jobId = randomUUID()
    const job: ImportJob = {
      id: jobId,
      status: 'pending',
      companyCode,
      branchCode,
      totalRecords: rows.length,
      recordsProcessed: 0,
      successCount: 0,
      errorCount: 0,
      updatedCount: 0,
      areasCreated: 0,
      errors: [],
      createdAt: new Date(),
      updatedAt: new Date()
    }

    importJobs.set(jobId, job)

    // Start async processing
    setImmediate(() => {
      this.processImportJob(job, rows, mapping, userId, options)
        .catch(error => {
          job.status = 'failed'
          job.errors.push(`Import failed: ${error.message}`)
          job.updatedAt = new Date()
          job.completedAt = new Date()
        })
    })

    return { jobId }
  }

  /**
   * Get import job status
   */
  async getImportStatus(jobId: string): Promise<ImportJob | null> {
    return importJobs.get(jobId) || null
  }

  // --------------------------------------------------------------------------
  // Private Helper Methods
  // --------------------------------------------------------------------------

  private validateFile(file: Express.Multer.File): void {
    if (!file) {
      throw createError('No file uploaded', 400)
    }
    if (!file.buffer || file.buffer.length === 0) {
      throw createError('File is empty', 400)
    }
    if (!file.originalname?.toLowerCase().endsWith('.csv')) {
      throw createError('File must be a CSV file', 400)
    }
    if (file.size > 50 * 1024 * 1024) { // 50MB limit for large files
      throw createError('File size exceeds 50MB limit', 400)
    }
  }

  private parseCSVRows(buffer: Buffer, options: { limit?: number } = {}): Record<string, string>[] {
    try {
      const content = buffer.toString('utf-8')
      const rows = parse(content, {
        columns: true,
        bom: true,
        skip_empty_lines: true,
        trim: true,
        to: options.limit,
        relax_column_count: true // Allow inconsistent column counts
      }) as Record<string, string>[]

      return rows.map(row => {
        const cleanRow: Record<string, string> = {}
        for (const [key, value] of Object.entries(row)) {
          cleanRow[key] = (value || '').toString().trim()
        }
        return cleanRow
      })
    } catch (error: any) {
      throw createError(`Failed to parse CSV: ${error.message}`, 400)
    }
  }

  private generateSmartMapping(headers: string[]): ColumnMapping {
    const mapping: ColumnMapping = {}

    // Define exact and fuzzy mappings
    const mappingRules: Record<string, string[]> = {
      'ConsumerNo': ['consumerno', 'consumer no', 'consumerid', 'consumer id'],
      'ConsumerName': ['consumername', 'consumer name', 'name'],
      'AddressLine1': ['addressline1', 'address line 1', 'address1'],
      'AddressLine2': ['addressline2', 'address line 2', 'address2'],
      'AddressLine3': ['addressline3', 'address line 3', 'address3'],
      'PIN': ['pin', 'pincode', 'pin code', 'postal'],
      'ResidencePhoneNo': ['residencephoneno', 'residence phone', 'home phone'],
      'OfficePhoneNo': ['officephoneno', 'office phone'],
      'MobileNo': ['mobileno', 'mobile', 'mobile no', 'phone'],
      'Email': ['email', 'e-mail'],
      'Taluka': ['taluka'],
      'Area': ['area'],
      'CylinderPackageCode': ['cylinderpackagecode'],
      'PackageCodeDescription': ['packagecodedescription'],
      'CylinderQuantity': ['cylinderquantity'],
      'CylinderDepositAmount': ['cylinderdepositamount'],
      'RegulatorCode': ['regulatorcode'],
      'RegulatorCodeDescription': ['regulatorcodedescription'],
      'RegulatorQuantity': ['regulatorquantity', 'regulator qty'],
      'RegulatorDepositAmount': ['regulatordepositamount', 'regulator deposit'],
      'TypeOfConnection': ['typeofconnection', 'connection type', 'type'],
      'NatureOfConnection': ['natureofconnection', 'nature', 'connection nature'],
      'AdditionalCylinderQty': ['additionalcylinderqty', 'additional cylinder', 'add cylinder'],
      'DepositAmount': ['depositamount', 'deposit', 'total deposit'],
      'AvgMonthlyConsumption': ['avgmonthlyconsumption', 'monthly consumption', 'avg consumption'],
      'EKYCFlag': ['ekycflag', 'ekyc flag', 'ekyc'],
      'EKYCDate': ['ekycdate', 'ekyc date']
    }

    headers.forEach(header => {
      const normalized = header.toLowerCase().replace(/[^a-z0-9]/g, '')

      for (const [dbField, patterns] of Object.entries(mappingRules)) {
        if (patterns.some(pattern => normalized.includes(pattern.replace(/[^a-z0-9]/g, '')))) {
          mapping[header] = dbField
          break
        }
      }

      // If no match found, set to null (ignore column)
      if (!mapping[header]) {
        mapping[header] = null
      }
    })

    return mapping
  }

  private async getExistingAreas(companyCode: number, branchCode: number): Promise<string[]> {
    const areas = await prisma.aPP_MAST_Areas.findMany({
      where: { CompanyCode: companyCode, BranchCode: branchCode },
      select: { AreaName: true }
    })
    return areas.map(a => a.AreaName || '').filter(Boolean)
  }

  private processPreviewRow(
    row: Record<string, string>,
    rowNumber: number,
    mapping: ColumnMapping,
    existingAreas: string[]
  ): PreviewRow {
    const warnings: string[] = []
    const data: Record<string, any> = {}

    // Map CSV columns to DB fields
    for (const [csvColumn, dbField] of Object.entries(mapping)) {
      if (!dbField) continue // Skip ignored columns

      const value = row[csvColumn]

      // Store the value
      data[dbField] = value || null

      // Check for area warnings
      if (dbField === 'Area' && value && !existingAreas.includes(value)) {
        warnings.push(`New area "${value}" will be created`)
      }
    }

    return {
      rowNumber,
      data,
      warnings
    }
  }

  private async processImportJob(
    job: ImportJob,
    rows: Record<string, string>[],
    mapping: ColumnMapping,
    userId: string,
    options: { batchSize?: number }
  ): Promise<void> {
    try {
      job.status = 'running'
      job.startedAt = new Date()
      job.updatedAt = new Date()

      const batchSize = options.batchSize || 100
      const { companyCode, branchCode } = job

      // Get or create areas first
      const areaMap = await this.ensureAreasExist(rows, mapping, companyCode, branchCode, userId, job)

      // Get next consumer ID
      const maxConsumerId = await this.getMaxConsumerId(companyCode, branchCode)
      let nextAutoId = maxConsumerId + 1

      // Process in batches
      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize)

        await this.processBatch(
          batch,
          job,
          mapping,
          areaMap,
          userId,
          nextAutoId,
          i
        )

        nextAutoId += batch.length

        // Update progress
        job.recordsProcessed = Math.min(i + batchSize, rows.length)
        job.updatedAt = new Date()
      }

      job.status = 'completed'
      job.completedAt = new Date()
      job.updatedAt = new Date()

    } catch (error: any) {
      job.status = 'failed'
      job.errors.push(`Import processing failed: ${error.message}`)
      job.completedAt = new Date()
      job.updatedAt = new Date()
      throw error
    }
  }

  private async ensureAreasExist(
    rows: Record<string, string>[],
    mapping: ColumnMapping,
    companyCode: number,
    branchCode: number,
    userId: string,
    job: ImportJob
  ): Promise<Map<string, bigint>> {
    const areaColumn = Object.keys(mapping).find(k => mapping[k] === 'Area')
    const areaMap = new Map<string, bigint>()

    if (!areaColumn) return areaMap

    // Get existing areas
    const existingAreas = await prisma.aPP_MAST_Areas.findMany({
      where: { CompanyCode: companyCode, BranchCode: branchCode },
      select: { AreaID: true, AreaName: true }
    })

    existingAreas.forEach(area => {
      if (area.AreaName) {
        areaMap.set(area.AreaName, area.AreaID)
      }
    })

    // Find unique new areas
    const newAreas = new Set<string>()
    rows.forEach(row => {
      const areaName = row[areaColumn]?.trim()
      if (areaName && !areaMap.has(areaName)) {
        newAreas.add(areaName)
      }
    })

    // Create new areas
    if (newAreas.size > 0) {
      const maxAreaId = existingAreas.length > 0
        ? Math.max(...existingAreas.map(a => Number(a.AreaID)))
        : 0

      let nextAreaId = BigInt(maxAreaId + 1)

      for (const areaName of newAreas) {
        try {
          await prisma.aPP_MAST_Areas.create({
            data: {
              CompanyCode: companyCode,
              BranchCode: branchCode,
              AreaID: nextAreaId,
              AreaName: areaName,
              ActiveFlag: 'Y',
              createdid: userId,
              createddate: new Date()
            }
          })

          areaMap.set(areaName, nextAreaId)
          job.areasCreated++
          nextAreaId++
        } catch (error: any) {
          job.errors.push(`Failed to create area "${areaName}": ${error.message}`)
        }
      }
    }

    return areaMap
  }

  private async processBatch(
    batch: Record<string, string>[],
    job: ImportJob,
    mapping: ColumnMapping,
    areaMap: Map<string, bigint>,
    userId: string,
    startingAutoId: number,
    batchStartIndex: number
  ): Promise<void> {
    const { companyCode, branchCode } = job

    for (let i = 0; i < batch.length; i++) {
      const row = batch[i]
      const rowNumber = batchStartIndex + i + 2

      try {
        // Map row data
        const consumerData = this.mapRowToConsumerData(row, mapping, areaMap, startingAutoId + i)

        // Check if consumer exists (by ConsumerID)
        const existing = await prisma.aPP_MAST_Consumers.findUnique({
          where: {
            CompanyCode_BranchCode_ConsumerID: {
              CompanyCode: companyCode,
              BranchCode: branchCode,
              ConsumerID: consumerData.ConsumerID
            }
          }
        })

        if (existing) {
          // Update existing consumer
          await prisma.aPP_MAST_Consumers.update({
            where: {
              CompanyCode_BranchCode_ConsumerID: {
                CompanyCode: companyCode,
                BranchCode: branchCode,
                ConsumerID: consumerData.ConsumerID
              }
            },
            data: {
              ...consumerData,
              updatedid: userId,
              updateddate: new Date()
            }
          })
          job.updatedCount++
        } else {
          // Create new consumer
          await prisma.aPP_MAST_Consumers.create({
            data: {
              CompanyCode: companyCode,
              BranchCode: branchCode,
              ...consumerData,
              ActiveFlag: 'Y',
              createdid: userId,
              createddate: new Date()
            }
          })
          job.successCount++
        }
      } catch (error: any) {
        job.errorCount++
        job.errors.push(`Row ${rowNumber}: ${error.message}`)
      }
    }
  }

  private mapRowToConsumerData(
    row: Record<string, string>,
    mapping: ColumnMapping,
    areaMap: Map<string, bigint>,
    autoId: number
  ): any {
    const data: any = {
      ProductParentID: 1 // Default
    }

    for (const [csvColumn, dbField] of Object.entries(mapping)) {
      if (!dbField) continue

      const value = row[csvColumn]?.trim()
      if (!value) continue

      switch (dbField) {
        case 'ConsumerNo':
          data.ConsumerID = parseInt(value) || autoId
          break
        case 'ConsumerName':
          data.ConsumerName = value
          break
        case 'Area':
          data.AreaID = areaMap.get(value) || null
          break
        case 'PIN':
          data.PinCode = parseInt(value) || null
          break
        case 'CylinderQuantity':
          data.CylinderHoldingQuantity = parseInt(value) || null
          break
        case 'RegulatorQuantity':
          data.RegulatorHoldingQuantity = parseInt(value) || null
          break
        case 'AdditionalCylinderQty':
          data.AdditionalCylinderQty = parseInt(value) || null
          break
        case 'AvgMonthlyConsumption':
          data.AvgMonthlyConsumption = parseInt(value) || null
          break
        case 'CylinderDepositAmount':
        case 'RegulatorDepositAmount':
        case 'DepositAmount':
          data[dbField] = parseFloat(value) || null
          break
        case 'EKYCDate':
          data.EKYCDate = this.parseDate(value)
          break
        case 'TypeOfConnection':
          data.TypeCode = value
          break
        case 'NatureOfConnection':
          data.NatureCode = value
          break
        case 'CylinderPackageCode':
          data.PackageCode = value
          break
        case 'PackageCodeDescription':
          data.PackageCodeDescription = value
          break
        case 'RegulatorCodeDescription':
          data.RegulatorCodeDescription = value
          break
        default:
          data[dbField] = value
      }
    }

    // Ensure ConsumerID is set
    if (!data.ConsumerID) {
      data.ConsumerID = autoId
    }

    return data
  }

  private parseDate(dateStr: string): Date | null {
    if (!dateStr || dateStr === '-') return null

    try {
      // Try DD-MM-YYYY format
      const parts = dateStr.split('-')
      if (parts.length === 3) {
        const day = parseInt(parts[0])
        const month = parseInt(parts[1]) - 1
        const year = parseInt(parts[2])
        return new Date(year, month, day)
      }

      // Try ISO format
      const date = new Date(dateStr)
      return isNaN(date.getTime()) ? null : date
    } catch {
      return null
    }
  }

  private async getMaxConsumerId(companyCode: number, branchCode: number): Promise<number> {
    const result = await prisma.aPP_MAST_Consumers.aggregate({
      where: { CompanyCode: companyCode, BranchCode: branchCode },
      _max: { ConsumerID: true }
    })
    return result._max.ConsumerID || 0
  }
}
