import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useCompany } from '@/contexts/CompanyContext'
import { ArrowLeft, Upload, Check, AlertCircle } from 'lucide-react'

type WizardStep = 'upload' | 'map' | 'preview' | 'importing' | 'complete'

interface ColumnMapping {
  [csvHeader: string]: string | null
}

interface PreviewRow {
  rowNumber: number
  data: Record<string, any>
  warnings: string[]
}

interface ImportJob {
  id: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  totalRecords: number
  recordsProcessed: number
  successCount: number
  errorCount: number
  updatedCount: number
  areasCreated: number
  errors: string[]
}

export default function ConsumerImportPage() {
  const { selectedCompany } = useCompany()
  const navigate = useNavigate()

  const [step, setStep] = useState<WizardStep>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [headers, setHeaders] = useState<string[]>([])
  const [mapping, setMapping] = useState<ColumnMapping>({})
  const [previewData, setPreviewData] = useState<PreviewRow[]>([])
  const [totalRows, setTotalRows] = useState(0)
  const [existingAreas, setExistingAreas] = useState<string[]>([])
  const [newAreas, setNewAreas] = useState<string[]>([])
  const [jobId, setJobId] = useState<string | null>(null)
  const [job, setJob] = useState<ImportJob | null>(null)
  const [loading, setLoading] = useState(false)

  const getAuthToken = () => {
    const auth = localStorage.getItem('auth-storage')
    if (!auth) return ''
    try {
      const parsed = JSON.parse(auth)
      return parsed?.state?.apiToken || ''
    } catch {
      return ''
    }
  }

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api/v1'

  // Step 1: Upload and analyze file
  const onDrop = async (acceptedFiles: File[]) => {
    if (!selectedCompany || acceptedFiles.length === 0) return

    const uploadedFile = acceptedFiles[0]
    setFile(uploadedFile)
    setLoading(true)

    const formData = new FormData()
    formData.append('file', uploadedFile)

    try {
      const res = await fetch(`${apiUrl}/companies/${selectedCompany.id}/consumers/import/analyze`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getAuthToken()}` },
        body: formData
      })

      if (res.ok) {
        const json = await res.json()
        setHeaders(json.data?.headers || [])
        setMapping(json.data?.suggestedMapping || {})
        setStep('map')
      } else {
        const error = await res.json()
        alert(error.message || 'Failed to analyze file')
      }
    } catch (err) {
      alert('Error analyzing file')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/csv': ['.csv'] },
    maxFiles: 1,
    disabled: loading
  })

  // Step 2: Preview data with user's column mapping
  const handlePreviewData = async () => {
    if (!selectedCompany || !file) return

    setLoading(true)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('mapping', JSON.stringify(mapping))

    try {
      const res = await fetch(`${apiUrl}/companies/${selectedCompany.id}/consumers/import/preview`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getAuthToken()}` },
        body: formData
      })

      if (res.ok) {
        const json = await res.json()
        setPreviewData(json.data?.previewData || [])
        setTotalRows(json.data?.totalRows || 0)
        setExistingAreas(json.data?.existingAreas || [])
        setNewAreas(json.data?.newAreas || [])
        setStep('preview')
      } else {
        const error = await res.json()
        alert(error.message || 'Failed to preview data')
      }
    } catch (err) {
      alert('Error previewing data')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Step 3: Execute import
  const handleStartImport = async () => {
    if (!selectedCompany || !file) return

    setLoading(true)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('mapping', JSON.stringify(mapping))

    try {
      const res = await fetch(`${apiUrl}/companies/${selectedCompany.id}/consumers/import/execute`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getAuthToken()}` },
        body: formData
      })

      if (res.ok) {
        const json = await res.json()
        const importJobId = json.data?.jobId
        setJobId(importJobId)
        setStep('importing')
        pollJobStatus(importJobId)
      } else {
        const error = await res.json()
        alert(error.message || 'Failed to start import')
      }
    } catch (err) {
      alert('Error starting import')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Poll job status
  const pollJobStatus = (importJobId: string) => {
    if (!selectedCompany) return

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${apiUrl}/companies/${selectedCompany.id}/consumers/import/status/${importJobId}`, {
          headers: { 'Authorization': `Bearer ${getAuthToken()}` }
        })

        if (res.ok) {
          const json = await res.json()
          const jobData = json.data as ImportJob

          setJob(jobData)

          if (jobData.status === 'completed' || jobData.status === 'failed') {
            clearInterval(interval)
            setStep('complete')
          }
        }
      } catch (err) {
        console.error('Error polling job status:', err)
      }
    }, 1000) // Poll every second
  }

  const progressPercentage = job
    ? Math.round((job.recordsProcessed / job.totalRecords) * 100)
    : 0

  return (
    <div className="max-w-6xl mx-auto space-y-6 p-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" onClick={() => navigate('/masters/consumers')}>
          <ArrowLeft className="h-4 w-4 mr-2" />Back to Consumers
        </Button>
        <h1 className="text-2xl font-bold">Import Consumers from CSV</h1>
      </div>

      {/* Step 1: Upload */}
      {step === 'upload' && (
        <Card>
          <CardHeader>
            <CardTitle>Step 1: Upload CSV File</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? 'border-primary bg-primary/5'
                  : 'border-muted-foreground/25 hover:border-primary/50'
              } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <input {...getInputProps()} />
              <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              {loading ? (
                <p>Analyzing file...</p>
              ) : (
                <>
                  <p className="text-lg font-medium mb-2">
                    {isDragActive ? 'Drop the file here' : 'Drag & drop a CSV file here'}
                  </p>
                  <p className="text-sm text-muted-foreground">or click to select a file</p>
                  <p className="text-xs text-muted-foreground mt-4">
                    Supports up to 50MB • CSV files only
                  </p>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Map Columns */}
      {step === 'map' && (
        <Card>
          <CardHeader>
            <CardTitle>Step 2: Map CSV Columns to Database Fields</CardTitle>
            <p className="text-sm text-muted-foreground">
              Smart mapping has been applied. Review and adjust the column mappings below.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="p-2 text-left font-medium">CSV Column</th>
                    <th className="p-2 text-left font-medium">Maps To</th>
                  </tr>
                </thead>
                <tbody>
                  {headers.map((header) => (
                    <tr key={header} className="border-b">
                      <td className="p-2 font-mono text-xs">{header}</td>
                      <td className="p-2">
                        <select
                          className="w-full border border-input rounded px-3 py-1.5 text-sm"
                          value={mapping[header] || ''}
                          onChange={(e) =>
                            setMapping({ ...mapping, [header]: e.target.value || null })
                          }
                        >
                          <option value="">(Ignore this column)</option>
                          <option value="ConsumerNo">Consumer No</option>
                          <option value="ConsumerName">Consumer Name</option>
                          <option value="AddressLine1">Address Line 1</option>
                          <option value="AddressLine2">Address Line 2</option>
                          <option value="AddressLine3">Address Line 3</option>
                          <option value="PIN">PIN Code</option>
                          <option value="ResidencePhoneNo">Residence Phone</option>
                          <option value="OfficePhoneNo">Office Phone</option>
                          <option value="MobileNo">Mobile</option>
                          <option value="Email">Email</option>
                          <option value="Taluka">Taluka</option>
                          <option value="Area">Area</option>
                          <option value="CylinderPackageCode">Cylinder Package Code</option>
                          <option value="PackageCodeDescription">Package Description</option>
                          <option value="CylinderQuantity">Cylinder Quantity</option>
                          <option value="CylinderDepositAmount">Cylinder Deposit Amount</option>
                          <option value="RegulatorCode">Regulator Code</option>
                          <option value="RegulatorCodeDescription">Regulator Description</option>
                          <option value="RegulatorQuantity">Regulator Quantity</option>
                          <option value="RegulatorDepositAmount">Regulator Deposit Amount</option>
                          <option value="TypeOfConnection">Type of Connection</option>
                          <option value="NatureOfConnection">Nature of Connection</option>
                          <option value="AdditionalCylinderQty">Additional Cylinder Qty</option>
                          <option value="DepositAmount">Deposit Amount</option>
                          <option value="AvgMonthlyConsumption">Avg Monthly Consumption</option>
                          <option value="EKYCFlag">EKYC Flag</option>
                          <option value="EKYCDate">EKYC Date</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-3">
              <Button onClick={handlePreviewData} disabled={loading}>
                {loading ? 'Loading...' : 'Preview Data'}
              </Button>
              <Button variant="outline" onClick={() => setStep('upload')}>
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Preview */}
      {step === 'preview' && (
        <Card>
          <CardHeader>
            <CardTitle>Step 3: Preview & Confirm</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 bg-muted/30 rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">Total Records</p>
                <p className="text-2xl font-bold">{totalRows}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Preview Showing</p>
                <p className="text-2xl font-bold">{previewData.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Existing Areas</p>
                <p className="text-2xl font-bold text-blue-600">{existingAreas.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">New Areas</p>
                <p className="text-2xl font-bold text-green-600">{newAreas.length}</p>
              </div>
            </div>

            {/* New Areas Alert */}
            {newAreas.length > 0 && (
              <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
                <AlertCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div className="flex-1">
                  <p className="font-medium text-green-900">
                    {newAreas.length} new area(s) will be created
                  </p>
                  <p className="text-sm text-green-700 mt-1">
                    {newAreas.slice(0, 5).join(', ')}
                    {newAreas.length > 5 && ` and ${newAreas.length - 5} more...`}
                  </p>
                </div>
              </div>
            )}

            {/* Preview Table */}
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-muted/50 sticky top-0">
                  <tr>
                    <th className="p-2 text-left border">Row</th>
                    {Object.entries(mapping)
                      .filter(([_, value]) => value)
                      .map(([csvColumn, dbField]) => (
                        <th key={csvColumn} className="p-2 text-left border whitespace-nowrap">
                          {dbField}
                        </th>
                      ))}
                    <th className="p-2 text-left border">Warnings</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((row) => (
                    <tr key={row.rowNumber} className="border-b hover:bg-muted/25">
                      <td className="p-2 border">{row.rowNumber}</td>
                      {Object.entries(mapping)
                        .filter(([_, value]) => value)
                        .map(([csvColumn, dbField]) => (
                          <td key={csvColumn} className="p-2 border">
                            {row.data[dbField!] || '-'}
                          </td>
                        ))}
                      <td className="p-2 border">
                        {row.warnings.length > 0 ? (
                          <span className="text-xs text-orange-600">
                            {row.warnings.join('; ')}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex gap-3">
              <Button onClick={handleStartImport} disabled={loading}>
                {loading ? 'Starting...' : `Import ${totalRows} Records`}
              </Button>
              <Button variant="outline" onClick={() => setStep('map')}>
                Back to Mapping
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Importing */}
      {step === 'importing' && (
        <Card>
          <CardHeader>
            <CardTitle>Step 4: Importing Consumers...</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>
                  {job?.recordsProcessed || 0} of {job?.totalRecords || 0} records processed
                </span>
                <span className="font-medium">{progressPercentage}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-4 overflow-hidden">
                <div
                  className="bg-primary h-4 transition-all duration-300 flex items-center justify-center text-xs text-white"
                  style={{ width: `${progressPercentage}%` }}
                >
                  {progressPercentage > 10 && `${progressPercentage}%`}
                </div>
              </div>
            </div>

            {job && (
              <div className="grid grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-green-50 rounded">
                  <p className="text-2xl font-bold text-green-700">{job.successCount}</p>
                  <p className="text-xs text-green-600">Created</p>
                </div>
                <div className="p-3 bg-blue-50 rounded">
                  <p className="text-2xl font-bold text-blue-700">{job.updatedCount}</p>
                  <p className="text-xs text-blue-600">Updated</p>
                </div>
                <div className="p-3 bg-purple-50 rounded">
                  <p className="text-2xl font-bold text-purple-700">{job.areasCreated}</p>
                  <p className="text-xs text-purple-600">Areas Created</p>
                </div>
                <div className="p-3 bg-red-50 rounded">
                  <p className="text-2xl font-bold text-red-700">{job.errorCount}</p>
                  <p className="text-xs text-red-600">Errors</p>
                </div>
              </div>
            )}

            <p className="text-sm text-muted-foreground text-center">
              Please wait while we import your data. This may take a few minutes for large files.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Step 5: Complete */}
      {step === 'complete' && job && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {job.status === 'completed' ? (
                <>
                  <Check className="h-6 w-6 text-green-600" />
                  <span>Import Complete!</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-6 w-6 text-red-600" />
                  <span>Import Failed</span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-4 bg-green-50 rounded-lg text-center">
                <p className="text-3xl font-bold text-green-700">{job.successCount}</p>
                <p className="text-sm text-green-600">Consumers Created</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg text-center">
                <p className="text-3xl font-bold text-blue-700">{job.updatedCount}</p>
                <p className="text-sm text-blue-600">Consumers Updated</p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg text-center">
                <p className="text-3xl font-bold text-purple-700">{job.areasCreated}</p>
                <p className="text-sm text-purple-600">New Areas Created</p>
              </div>
              <div className="p-4 bg-red-50 rounded-lg text-center">
                <p className="text-3xl font-bold text-red-700">{job.errorCount}</p>
                <p className="text-sm text-red-600">Errors</p>
              </div>
            </div>

            {/* Errors */}
            {job.errors.length > 0 && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="font-medium text-red-900 mb-2">Import Errors:</p>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {job.errors.slice(0, 20).map((error, i) => (
                    <p key={i} className="text-sm text-red-700">
                      • {error}
                    </p>
                  ))}
                  {job.errors.length > 20 && (
                    <p className="text-sm text-red-600 italic">
                      ...and {job.errors.length - 20} more errors
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <Button onClick={() => navigate('/masters/consumers')}>
                Go to Consumer Master
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setStep('upload')
                  setFile(null)
                  setHeaders([])
                  setMapping({})
                  setPreviewData([])
                  setJob(null)
                  setJobId(null)
                }}
              >
                Import Another File
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
