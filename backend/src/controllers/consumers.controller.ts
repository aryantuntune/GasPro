import { Request, Response, NextFunction } from 'express'
import { ConsumersPrismaService } from '../services/consumers-prisma.service'
import { ConsumerImportService, ColumnMapping } from '../services/consumer-import.service'
import { createConsumerSchema, updateConsumerSchema } from '../schemas/validation'
import { createError } from '../middleware/errorHandler'

const service = new ConsumersPrismaService()
const importService = new ConsumerImportService()

export class ConsumersController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user
      const data = createConsumerSchema.parse(req.body)
      const id = await service.createConsumer(companyId, user.userId, data as any)
      res.status(201).json({ success: true, data: { id } })
    } catch (err) { next(err) }
  }

  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user
      const items = await service.getConsumers(companyCode, branchCode)
      res.status(200).json({ success: true, data: items })
    } catch (err) { next(err) }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, consumerId } = req.params
      const user = (req as any).user
      const updates = updateConsumerSchema.parse(req.body)
      await service.updateConsumer(companyId, user.userId, consumerId, updates as any)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId, consumerId } = req.params
      const user = (req as any).user
      await service.deleteConsumer(companyId, user.userId, consumerId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  async removeAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { companyId } = req.params
      const user = (req as any).user
      const deleteAll = (service as any)?.deleteAllConsumers

      if (typeof deleteAll !== 'function') {
        throw createError('Bulk delete consumers is not available', 501)
      }

      await deleteAll.call(service, companyId, user.userId)
      res.status(200).json({ success: true })
    } catch (err) { next(err) }
  }

  // ============================================================================
  // Import Methods
  // ============================================================================

  async analyzeImportFile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const file = (req as any).file as Express.Multer.File | undefined
      if (!file) {
        throw createError('No file uploaded', 400)
      }

      const result = await importService.analyzeHeaders(file)
      res.status(200).json({ success: true, data: result })
    } catch (err) { next(err) }
  }

  async previewImport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode } = user

      const file = (req as any).file as Express.Multer.File | undefined
      if (!file) {
        throw createError('No file uploaded', 400)
      }

      const mapping = this.parseColumnMapping((req.body as any)?.mapping)

      const result = await importService.previewImport(companyCode, branchCode, file, mapping)
      res.status(200).json({ success: true, data: result })
    } catch (err) { next(err) }
  }

  async executeImport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user
      const { companyCode, branchCode, userId } = user

      const file = (req as any).file as Express.Multer.File | undefined
      if (!file) {
        throw createError('No file uploaded', 400)
      }

      const mapping = this.parseColumnMapping((req.body as any)?.mapping)

      const result = await importService.startImport(companyCode, branchCode, userId, file, mapping)
      res.status(202).json({ success: true, data: result })
    } catch (err) { next(err) }
  }

  async getImportStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { jobId } = req.params
      if (!jobId) {
        throw createError('Job ID is required', 400)
      }

      const result = await importService.getImportStatus(jobId)
      if (!result) {
        throw createError('Import job not found', 404)
      }

      res.status(200).json({ success: true, data: result })
    } catch (err) { next(err) }
  }

  private parseColumnMapping(raw: unknown): ColumnMapping {
    if (typeof raw === 'string') {
      try {
        raw = JSON.parse(raw)
      } catch (error) {
        throw createError('Invalid column mapping payload', 400)
      }
    }

    if (!raw || typeof raw !== 'object') {
      throw createError('Missing column mapping', 400)
    }

    return raw as ColumnMapping
  }
}
