import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'
import { ArrowLeft, FileText, CheckCircle } from 'lucide-react'

interface SVParameter {
  id: string
  parameterType: string
  parameterCode: string
  parameterName: string
  parentParameterId?: string
  productId?: number
  basePrice?: number
  quantity?: number
  isActive: boolean
  displayOrder?: number
  config?: any
  children?: SVParameter[]
}

interface SVFormData {
  consumerNumber: string
  svNumber: string
  svDate: string
  consumerName: string
  mobileNumber1: string
  mobileNumber2: string
  addressLine1: string
  addressLine2: string
  addressLine3: string
  taluka: string
  pinCode: string
  state: string
  aadharCardNumber: string
  panCardNumber: string
}

interface BillItem {
  itemDescription: string
  itemType: string
  quantity: number
  rate: number
  amount: number
  totalAmount: number
}

interface BillCalculation {
  items: BillItem[]
  subTotal: number
  taxAmount: number
  totalAmount: number
}

type Step = 'cylinder-selection' | 'connection-selection' | 'form' | 'bill' | 'payment' | 'half-complete' | 'finalize' | 'complete'

export default function SubscriptionVoucherPage() {
  const { selectedCompany } = useCompany()

  // State
  const [currentStep, setCurrentStep] = useState<Step>('cylinder-selection')
  const [cylinderTypes, setCylinderTypes] = useState<SVParameter[]>([])
  const [selectedCylinderType, setSelectedCylinderType] = useState<SVParameter | null>(null)
  const [connectionOptions, setConnectionOptions] = useState<SVParameter[]>([])
  const [selectedConnectionOption, setSelectedConnectionOption] = useState<SVParameter | null>(null)
  const [formData, setFormData] = useState<SVFormData>({
    consumerNumber: '',
    svNumber: '',
    svDate: new Date().toISOString().split('T')[0],
    consumerName: '',
    mobileNumber1: '',
    mobileNumber2: '',
    addressLine1: '',
    addressLine2: '',
    addressLine3: '',
    taluka: '',
    pinCode: '',
    state: '',
    aadharCardNumber: '',
    panCardNumber: ''
  })
  const [bill, setBill] = useState<BillCalculation | null>(null)
  const [svId, setSvId] = useState<string | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'BANK' | 'CASH'>('CASH')
  const [transactionId, setTransactionId] = useState('')
  const [loading, setLoading] = useState(false)

  // Load cylinder types on mount
  useEffect(() => {
    loadCylinderTypes()
    initializeParameters()
  }, [selectedCompany])

  const initializeParameters = async () => {
    if (!selectedCompany) return
    try {
      const response = await api.post(`/companies/${selectedCompany.id}/sv-parameters/initialize`)
      if (!response.ok) {
        const error = await response.json()
        console.error('Failed to initialize parameters:', error)
      }
    } catch (error) {
      console.error('Failed to initialize parameters:', error)
    }
  }

  const loadCylinderTypes = async () => {
    if (!selectedCompany) return
    try {
      const response = await api.get(`/companies/${selectedCompany.id}/sv-parameters/cylinder-types`)
      if (response.ok) {
        const result = await response.json()
        setCylinderTypes(result.data || [])
      } else {
        const error = await response.json()
        console.error('Failed to load cylinder types:', error)
        alert(`Failed to load cylinder types: ${error.error?.message || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Failed to load cylinder types:', error)
      alert('Failed to load cylinder types. Please check console for details.')
    }
  }

  const handleCylinderTypeSelect = async (cylinderType: SVParameter) => {
    setSelectedCylinderType(cylinderType)

    // Load connection options
    if (!selectedCompany) return
    try {
      const response = await api.get(
        `/companies/${selectedCompany.id}/sv-parameters/connection-options/${cylinderType.id}`
      )
      if (response.ok) {
        const result = await response.json()
        setConnectionOptions(result.data || [])
        setCurrentStep('connection-selection')
      }
    } catch (error) {
      console.error('Failed to load connection options:', error)
      alert('Failed to load connection options')
    }
  }

  const handleConnectionOptionSelect = async (option: SVParameter) => {
    setSelectedConnectionOption(option)

    // Calculate bill
    if (!selectedCompany) return
    try {
      const response = await api.post(
        `/companies/${selectedCompany.id}/subscription-vouchers/calculate-bill`,
        { connectionOptionId: option.id }
      )
      if (response.ok) {
        const result = await response.json()
        setBill(result.data)
        setCurrentStep('form')
      }
    } catch (error) {
      console.error('Failed to calculate bill:', error)
      alert('Failed to calculate bill')
    }
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedCompany || !selectedCylinderType || !selectedConnectionOption) return

    setLoading(true)
    try {
      const response = await api.post(
        `/companies/${selectedCompany.id}/subscription-vouchers`,
        {
          ...formData,
          cylinderTypeParameterId: selectedCylinderType.id,
          connectionOptionParameterId: selectedConnectionOption.id
        }
      )

      if (response.ok) {
        const result = await response.json()
        setSvId(result.data.id)
        setCurrentStep('bill')
      } else {
        alert('Failed to create subscription voucher')
      }
    } catch (error) {
      console.error('Failed to create SV:', error)
      alert('Failed to create subscription voucher')
    } finally {
      setLoading(false)
    }
  }

  const handlePayment = async () => {
    if (!selectedCompany || !svId) return

    setLoading(true)
    try {
      const response = await api.post(
        `/companies/${selectedCompany.id}/subscription-vouchers/${svId}/payment`,
        {
          paymentMethod,
          transactionId: transactionId || undefined
        }
      )

      if (response.ok) {
        // Payment recorded - SV is now HALF_COMPLETE
        setCurrentStep('half-complete')
      } else {
        alert('Failed to process payment')
      }
    } catch (error) {
      console.error('Failed to process payment:', error)
      alert('Failed to process payment')
    } finally {
      setLoading(false)
    }
  }

  const handleFinalizeSV = async () => {
    if (!selectedCompany || !svId) return

    // Validate finalization fields
    if (!formData.consumerNumber || !formData.svNumber) {
      alert('Please fill Consumer Number and SV Number to finalize')
      return
    }

    setLoading(true)
    try {
      const response = await api.post(
        `/companies/${selectedCompany.id}/subscription-vouchers/${svId}/complete`,
        {
          consumerNumber: formData.consumerNumber,
          svNumber: formData.svNumber,
          svDate: formData.svDate
        }
      )

      if (response.ok) {
        setCurrentStep('complete')
      } else {
        alert('Failed to finalize subscription voucher')
      }
    } catch (error) {
      console.error('Failed to finalize SV:', error)
      alert('Failed to finalize subscription voucher')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setCurrentStep('cylinder-selection')
    setSelectedCylinderType(null)
    setSelectedConnectionOption(null)
    setConnectionOptions([])
    setFormData({
      consumerNumber: '',
      svNumber: '',
      svDate: new Date().toISOString().split('T')[0],
      consumerName: '',
      mobileNumber1: '',
      mobileNumber2: '',
      addressLine1: '',
      addressLine2: '',
      addressLine3: '',
      taluka: '',
      pinCode: '',
      state: '',
      aadharCardNumber: '',
      panCardNumber: ''
    })
    setBill(null)
    setSvId(null)
    setPaymentMethod('CASH')
    setTransactionId('')
  }

  if (!selectedCompany) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">No Company Selected</h2>
        <p className="text-muted-foreground">Please select a company to create subscription vouchers</p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Subscription Voucher (SV)</h1>
          <p className="text-muted-foreground">Create new gas connection subscription</p>
        </div>
        {currentStep !== 'cylinder-selection' && currentStep !== 'complete' && (
          <Button variant="outline" onClick={() => {
            if (currentStep === 'connection-selection') setCurrentStep('cylinder-selection')
            else if (currentStep === 'form') setCurrentStep('connection-selection')
            else if (currentStep === 'bill') setCurrentStep('form')
          }}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        )}
      </div>

      {/* Step Indicator */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between text-xs md:text-sm">
            <div className={`flex-1 text-center ${currentStep === 'cylinder-selection' ? 'font-bold text-blue-600' : 'text-gray-500'}`}>
              1. Cylinder
            </div>
            <div className={`flex-1 text-center ${currentStep === 'connection-selection' ? 'font-bold text-blue-600' : 'text-gray-500'}`}>
              2. Connection
            </div>
            <div className={`flex-1 text-center ${currentStep === 'form' ? 'font-bold text-blue-600' : 'text-gray-500'}`}>
              3. Details
            </div>
            <div className={`flex-1 text-center ${currentStep === 'bill' ? 'font-bold text-blue-600' : 'text-gray-500'}`}>
              4. Bill
            </div>
            <div className={`flex-1 text-center ${currentStep === 'half-complete' || currentStep === 'finalize' ? 'font-bold text-blue-600' : 'text-gray-500'}`}>
              5. Payment
            </div>
            <div className={`flex-1 text-center ${currentStep === 'complete' ? 'font-bold text-green-600' : 'text-gray-500'}`}>
              6. Complete
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cylinder Type Selection */}
      {currentStep === 'cylinder-selection' && (
        <Card>
          <CardHeader>
            <CardTitle>Select Cylinder Type</CardTitle>
            <CardDescription>Choose the type of gas cylinder for the new connection</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {cylinderTypes.map(type => (
                <Button
                  key={type.id}
                  variant="outline"
                  className="h-24 text-lg"
                  onClick={() => handleCylinderTypeSelect(type)}
                >
                  {type.parameterName}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Connection Option Selection */}
      {currentStep === 'connection-selection' && (
        <Card>
          <CardHeader>
            <CardTitle>Select Connection Option</CardTitle>
            <CardDescription>
              Selected: {selectedCylinderType?.parameterName}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {connectionOptions.map(option => (
                <Button
                  key={option.id}
                  variant="outline"
                  className="h-20 text-base"
                  onClick={() => handleConnectionOptionSelect(option)}
                >
                  {option.parameterName}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Consumer Details Form */}
      {currentStep === 'form' && (
        <Card>
          <CardHeader>
            <CardTitle>Consumer Details</CardTitle>
            <CardDescription>
              {selectedCylinderType?.parameterName} - {selectedConnectionOption?.parameterName}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
                <p className="text-sm text-amber-800 mb-2">
                  ℹ️ <strong>Note:</strong> Consumer Number, SV Number, and SV Date can be filled later before finalizing the voucher.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium">Consumer Number</label>
                  <Input
                    value={formData.consumerNumber}
                    onChange={(e) => setFormData({ ...formData, consumerNumber: e.target.value })}
                    placeholder="Leave blank for now"
                    className="bg-yellow-50"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">SV Number</label>
                  <Input
                    value={formData.svNumber}
                    onChange={(e) => setFormData({ ...formData, svNumber: e.target.value })}
                    placeholder="Leave blank for now"
                    className="bg-yellow-50"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">SV Date</label>
                  <Input
                    type="date"
                    value={formData.svDate}
                    onChange={(e) => setFormData({ ...formData, svDate: e.target.value })}
                    className="bg-yellow-50"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Consumer Name *</label>
                <Input
                  required
                  value={formData.consumerName}
                  onChange={(e) => setFormData({ ...formData, consumerName: e.target.value })}
                  placeholder="Enter consumer name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Mobile Number 1 *</label>
                  <Input
                    required
                    type="tel"
                    value={formData.mobileNumber1}
                    onChange={(e) => setFormData({ ...formData, mobileNumber1: e.target.value })}
                    placeholder="Enter mobile number"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Mobile Number 2 *</label>
                  <Input
                    required
                    type="tel"
                    value={formData.mobileNumber2}
                    onChange={(e) => setFormData({ ...formData, mobileNumber2: e.target.value })}
                    placeholder="Enter alternate number"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium">Address Line 1 *</label>
                  <Input
                    required
                    value={formData.addressLine1}
                    onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                    placeholder="House/Flat No."
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Address Line 2 *</label>
                  <Input
                    required
                    value={formData.addressLine2}
                    onChange={(e) => setFormData({ ...formData, addressLine2: e.target.value })}
                    placeholder="Street/Area"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Address Line 3 *</label>
                  <Input
                    required
                    value={formData.addressLine3}
                    onChange={(e) => setFormData({ ...formData, addressLine3: e.target.value })}
                    placeholder="Landmark"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium">Taluka *</label>
                  <Input
                    required
                    value={formData.taluka}
                    onChange={(e) => setFormData({ ...formData, taluka: e.target.value })}
                    placeholder="Enter taluka"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Pincode *</label>
                  <Input
                    required
                    value={formData.pinCode}
                    onChange={(e) => setFormData({ ...formData, pinCode: e.target.value })}
                    placeholder="Enter pincode"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">State *</label>
                  <Input
                    required
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    placeholder="Enter state"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Aadhar Card Number *</label>
                  <Input
                    required
                    value={formData.aadharCardNumber}
                    onChange={(e) => setFormData({ ...formData, aadharCardNumber: e.target.value })}
                    placeholder="Enter Aadhar number"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">PAN Card Number *</label>
                  <Input
                    required
                    value={formData.panCardNumber}
                    onChange={(e) => setFormData({ ...formData, panCardNumber: e.target.value })}
                    placeholder="Enter PAN number"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={loading}>
                  {loading ? 'Creating...' : 'Continue to Bill'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Bill Preview */}
      {currentStep === 'bill' && bill && (
        <Card>
          <CardHeader>
            <CardTitle>Bill Preview</CardTitle>
            <CardDescription>Review the subscription charges</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-2">Consumer: {formData.consumerName}</h3>
                <p className="text-sm text-muted-foreground">
                  {formData.addressLine1}, {formData.addressLine2}, {formData.addressLine3}
                </p>
                <p className="text-sm text-muted-foreground">
                  {formData.taluka}, {formData.state} - {formData.pinCode}
                </p>
              </div>

              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Item Description</th>
                    <th className="text-right p-2">Qty</th>
                    <th className="text-right p-2">Rate</th>
                    <th className="text-right p-2">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {bill.items.map((item, index) => (
                    <tr key={index} className="border-b">
                      <td className="p-2">{item.itemDescription}</td>
                      <td className="text-right p-2">{item.quantity}</td>
                      <td className="text-right p-2">₹{item.rate.toFixed(2)}</td>
                      <td className="text-right p-2">₹{item.totalAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-b">
                    <td colSpan={3} className="text-right p-2 font-medium">Sub Total:</td>
                    <td className="text-right p-2 font-medium">₹{bill.subTotal.toFixed(2)}</td>
                  </tr>
                  {bill.taxAmount > 0 && (
                    <tr className="border-b">
                      <td colSpan={3} className="text-right p-2">Tax:</td>
                      <td className="text-right p-2">₹{bill.taxAmount.toFixed(2)}</td>
                    </tr>
                  )}
                  <tr>
                    <td colSpan={3} className="text-right p-2 text-lg font-bold">Total Amount:</td>
                    <td className="text-right p-2 text-lg font-bold">₹{bill.totalAmount.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>

              <div className="space-y-4 mt-6">
                <h3 className="font-semibold">Payment Method</h3>
                <div className="grid grid-cols-3 gap-4">
                  <Button
                    variant={paymentMethod === 'CASH' ? 'default' : 'outline'}
                    onClick={() => setPaymentMethod('CASH')}
                  >
                    Cash
                  </Button>
                  <Button
                    variant={paymentMethod === 'UPI' ? 'default' : 'outline'}
                    onClick={() => setPaymentMethod('UPI')}
                  >
                    UPI
                  </Button>
                  <Button
                    variant={paymentMethod === 'BANK' ? 'default' : 'outline'}
                    onClick={() => setPaymentMethod('BANK')}
                  >
                    Bank / Card
                  </Button>
                </div>

                {(paymentMethod === 'UPI' || paymentMethod === 'BANK') && (
                  <div>
                    <label className="text-sm font-medium">Transaction ID</label>
                    <Input
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="Enter transaction ID"
                    />
                  </div>
                )}

                <div className="flex justify-end">
                  <Button onClick={handlePayment} disabled={loading}>
                    {loading ? 'Processing...' : 'Process Payment'}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Half Complete - Payment Recorded */}
      {currentStep === 'half-complete' && (
        <Card>
          <CardContent className="p-8">
            <div className="text-center mb-6">
              <div className="h-16 w-16 bg-amber-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                <FileText className="h-8 w-8 text-amber-600" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Payment Recorded Successfully!</h2>
              <p className="text-muted-foreground mb-4">
                The payment has been processed and saved. The SV is now in <strong>HALF_COMPLETE</strong> status.
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-blue-800">
                  <strong>Next Step:</strong> To complete the SV and add the consumer to the Consumer Master,
                  you need to finalize the Consumer Number, SV Number, and SV Date.
                </p>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <h3 className="font-semibold">Options:</h3>
              <div className="grid grid-cols-2 gap-4">
                <Button
                  variant="default"
                  onClick={() => setCurrentStep('finalize')}
                  className="h-20"
                >
                  <div className="text-center">
                    <div className="font-bold">Finalize Now</div>
                    <div className="text-xs">Complete the SV and add consumer</div>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  onClick={handleReset}
                  className="h-20"
                >
                  <div className="text-center">
                    <div className="font-bold">Create Another SV</div>
                    <div className="text-xs">Start a new subscription voucher</div>
                  </div>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Finalize SV */}
      {currentStep === 'finalize' && (
        <Card>
          <CardHeader>
            <CardTitle>Finalize Subscription Voucher</CardTitle>
            <CardDescription>
              Complete the final details to add the consumer to the Consumer Master
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm text-green-800">
                  ✓ Payment has been recorded<br />
                  ✓ Consumer details saved<br />
                  ✓ Bill generated and saved
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">Required Fields for Completion:</h3>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium">Consumer Number *</label>
                    <Input
                      required
                      value={formData.consumerNumber}
                      onChange={(e) => setFormData({ ...formData, consumerNumber: e.target.value })}
                      placeholder="Enter consumer number"
                      className="border-2"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">SV Number *</label>
                    <Input
                      required
                      value={formData.svNumber}
                      onChange={(e) => setFormData({ ...formData, svNumber: e.target.value })}
                      placeholder="Enter SV number"
                      className="border-2"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">SV Date *</label>
                    <Input
                      required
                      type="date"
                      value={formData.svDate}
                      onChange={(e) => setFormData({ ...formData, svDate: e.target.value })}
                      className="border-2"
                    />
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <p className="text-sm text-amber-800">
                    <strong>Important:</strong> Once finalized, the consumer will be added to the Consumer Master
                    and the SV status will be marked as COMPLETED. This action cannot be undone.
                  </p>
                </div>

                <div className="flex justify-end gap-4">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep('half-complete')}
                  >
                    Go Back
                  </Button>
                  <Button
                    onClick={handleFinalizeSV}
                    disabled={loading || !formData.consumerNumber || !formData.svNumber}
                  >
                    {loading ? 'Finalizing...' : 'Finalize & Complete SV'}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Complete */}
      {currentStep === 'complete' && (
        <Card>
          <CardContent className="p-12 text-center">
            <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Subscription Voucher Completed Successfully!</h2>
            <p className="text-muted-foreground mb-2">
              Consumer Number: <strong>{formData.consumerNumber}</strong>
            </p>
            <p className="text-muted-foreground mb-2">
              SV Number: <strong>{formData.svNumber}</strong>
            </p>
            <p className="text-muted-foreground mb-6">
              The consumer has been added to the Consumer Master
            </p>
            <Button onClick={handleReset}>
              Create Another SV
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
