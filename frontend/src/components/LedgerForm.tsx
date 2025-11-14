import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'

interface LedgerFormProps {
  groups: any[]
  onSubmit: (data: any) => Promise<void>
  onCancel?: () => void
  isLoading?: boolean
}

export default function LedgerForm({ groups, onSubmit, onCancel, isLoading = false }: LedgerFormProps) {
  // ============================================================================
  // SECTION 1: BASIC ACCOUNT INFORMATION
  // ============================================================================
  const [ledgerName, setLedgerName] = useState('')
  const [ledgerGroupId, setLedgerGroupId] = useState('')
  const [openingBal, setOpeningBal] = useState(0)
  const [isDr, setIsDr] = useState(true)
  const [tallyCode, setTallyCode] = useState('')
  const [activeFlag, setActiveFlag] = useState(true)

  // ============================================================================
  // SECTION 2: ACCOUNT TYPE (Controls visibility of Personal/Company sections)
  // ============================================================================
  const [accountType, setAccountType] = useState<'Personal' | 'Company'>('Personal')

  // ============================================================================
  // SECTION 3A: PERSONAL DETAILS (Conditional)
  // ============================================================================
  const [firstName, setFirstName] = useState('')
  const [middleName, setMiddleName] = useState('')
  const [lastName, setLastName] = useState('')
  const [dob, setDob] = useState('')
  const [pan, setPan] = useState('')
  const [aadhar, setAadhar] = useState('')

  // ============================================================================
  // SECTION 3B: COMPANY DETAILS (Conditional)
  // ============================================================================
  const [companyName, setCompanyName] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [companyPan, setCompanyPan] = useState('')
  const [gstNumber, setGstNumber] = useState('')
  const [licenseNo, setLicenseNo] = useState('')

  // ============================================================================
  // SECTION 4: ADDRESS INFORMATION
  // ============================================================================
  const [address1, setAddress1] = useState('')
  const [address2, setAddress2] = useState('')
  const [city, setCity] = useState('')
  const [district, setDistrict] = useState('')
  const [state, setState] = useState('')
  const [pin, setPin] = useState('')
  const [country, setCountry] = useState('India')

  // ============================================================================
  // SECTION 5: CONTACT INFORMATION
  // ============================================================================
  const [mobile1, setMobile1] = useState('')
  const [mobile2, setMobile2] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [fax, setFax] = useState('')

  // ============================================================================
  // SECTION 6: BANK ACCOUNT DETAILS
  // ============================================================================
  const [bankName, setBankName] = useState('')
  const [branchName, setBranchName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [ifscCode, setIfscCode] = useState('')
  const [bankAccountType, setBankAccountType] = useState('Savings')

  // ============================================================================
  // SECTION 7: TAX & REGULATORY INFORMATION
  // ============================================================================
  const [hsnSac, setHsnSac] = useState('')
  const [gstTax, setGstTax] = useState<number | ''>('')
  const [taxType, setTaxType] = useState('')
  const [bbRef, setBbRef] = useState(false)

  // ============================================================================
  // SECTION 8: BUSINESS TERMS & CREDIT POLICY
  // ============================================================================
  const [creditDays, setCreditDays] = useState(0)
  const [creditLimit, setCreditLimit] = useState(0)
  const [discountPercent, setDiscountPercent] = useState(0)

  // ============================================================================
  // ERROR STATES
  // ============================================================================
  const [errors, setErrors] = useState<Record<string, boolean>>({})

  // ============================================================================
  // VALIDATIONS
  // ============================================================================
  const validateForm = () => {
    const newErrors: Record<string, boolean> = {}

    if (!ledgerName.trim()) {
      newErrors.ledgerName = true
    }
    if (!ledgerGroupId) {
      newErrors.ledgerGroupId = true
    }
    if (accountType === 'Personal' && pan && pan.length !== 10) {
      newErrors.pan = true
      alert('PAN must be 10 characters')
    }
    if (accountType === 'Company' && companyPan && companyPan.length !== 10) {
      newErrors.companyPan = true
      alert('Company PAN must be 10 characters')
    }
    if (gstNumber && gstNumber.length !== 15) {
      newErrors.gstNumber = true
      alert('GST Number must be 15 characters')
    }
    if (email && !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      newErrors.email = true
      alert('Please enter a valid email address')
    }
    if (ifscCode && ifscCode.length !== 11) {
      newErrors.ifscCode = true
      alert('IFSC Code must be 11 characters')
    }
    if (mobile1 && mobile1.length !== 10) {
      newErrors.mobile1 = true
      alert('Mobile 1 must be 10 digits')
    }
    if (mobile2 && mobile2.length !== 10) {
      newErrors.mobile2 = true
      alert('Mobile 2 must be 10 digits')
    }
    if (pin && pin.length !== 6) {
      newErrors.pin = true
      alert('PIN Code must be 6 digits')
    }

    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      if (newErrors.ledgerName || newErrors.ledgerGroupId) {
        alert('Please fill all required fields (marked with *)')
      }
      return false
    }
    return true
  }

  const handleSubmit = async () => {
    if (!validateForm()) return

    const payload: any = {
      ledgerName,
      groupId: ledgerGroupId,
      openingBalance: openingBal,
      isDr,
      tallyCode: tallyCode || undefined,
      hsnSac: hsnSac || undefined,
      gstTax: gstTax ? parseFloat(gstTax.toString()) : undefined,
      taxType: taxType || undefined,
      bbRef: bbRef ? 'Y' : 'N',
      mailingDetails: {
        // Name based on account type
        name: accountType === 'Personal'
          ? `${firstName} ${middleName} ${lastName}`.trim()
          : companyName,
        firstName: firstName || undefined,
        middleName: middleName || undefined,
        lastName: lastName || undefined,
        contactPerson: contactPerson || undefined,

        // Address
        address1: address1 || undefined,
        address2: address2 || undefined,
        city: city || undefined,
        district: district || undefined,
        state: state || undefined,
        pin: pin || undefined,
        country: country || undefined,

        // Contact
        mobile1: mobile1 || undefined,
        mobile2: mobile2 || undefined,
        resiPhone: phone || undefined,
        emailAddress: email || undefined,
        fax: fax || undefined,

        // Personal/Company specific
        pan: accountType === 'Personal' ? pan || undefined : undefined,
        aadharNo: accountType === 'Personal' ? aadhar || undefined : undefined,
        gstNumber: accountType === 'Company' ? gstNumber || undefined : undefined,
        licenseNo: accountType === 'Company' ? licenseNo || undefined : undefined,

        // Date
        dateOfBirth: dob ? dob : undefined,

        // Business Terms
        creditdDays: creditDays || 0,
        creditAmountLimit: creditLimit || 0,
        discoutPer: discountPercent || 0,

        // Bank details (stored as extended details)
        bankName: bankName || undefined,
        bankBranch: branchName || undefined,
        accountNumber: accountNumber || undefined,
        ifscCode: ifscCode || undefined,
        bankAccountType: bankAccountType || undefined
      }
    }

    await onSubmit(payload)
  }

  return (
    <Card className="w-full">
      <CardContent className="p-4">
        <h3 className="text-lg font-semibold mb-4">Create New Ledger Account</h3>

        <Tabs defaultValue="basic">
          <TabsList className="grid w-full grid-cols-6 mb-4">
            <TabsTrigger value="basic">1. Basic Info</TabsTrigger>
            <TabsTrigger value="identity">2. Identity</TabsTrigger>
            <TabsTrigger value="contact">3. Contact</TabsTrigger>
            <TabsTrigger value="banking">4. Banking</TabsTrigger>
            <TabsTrigger value="accounting">5. Accounting</TabsTrigger>
            <TabsTrigger value="review">6. Review</TabsTrigger>
          </TabsList>

          {/* ===================================================================== */}
          {/* TAB 1: BASIC INFORMATION */}
          {/* ===================================================================== */}
          <TabsContent value="basic" className="space-y-4">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Let's start with the essential information about this ledger account.</p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Account Name *</label>
                  <Input
                    value={ledgerName}
                    onChange={(e) => {
                      setLedgerName(e.target.value)
                      if (errors.ledgerName && e.target.value.trim()) {
                        setErrors(prev => ({ ...prev, ledgerName: false }))
                      }
                    }}
                    placeholder="e.g., HDFC Bank, Sales Account"
                    className={`mt-1 ${errors.ledgerName ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  />
                  {errors.ledgerName && <p className="text-xs text-red-500 mt-1">Account Name is required</p>}
                </div>
                <div>
                  <label className="text-sm font-medium">Account Group *</label>
                  <select
                    className={`w-full h-10 border rounded-md bg-background px-3 mt-1 ${errors.ledgerGroupId ? 'border-red-500' : 'border-input'}`}
                    value={ledgerGroupId}
                    onChange={(e) => {
                      setLedgerGroupId(e.target.value)
                      if (errors.ledgerGroupId && e.target.value) {
                        setErrors(prev => ({ ...prev, ledgerGroupId: false }))
                      }
                    }}
                  >
                    <option value="">Select Group</option>
                    {groups.map(g => (
                      <option key={g.id} value={g.id}>
                        {g.groupName} ({g.nature})
                      </option>
                    ))}
                  </select>
                  {errors.ledgerGroupId && <p className="text-xs text-red-500 mt-1">Account Group is required</p>}
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-md">
                <label className="text-sm font-medium block mb-3">Account Type *</label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={accountType === 'Personal'}
                      onChange={() => setAccountType('Personal')}
                      className="h-4 w-4"
                    />
                    <span className="text-sm">Personal Account</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      checked={accountType === 'Company'}
                      onChange={() => setAccountType('Company')}
                      className="h-4 w-4"
                    />
                    <span className="text-sm">Company Account</span>
                  </label>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ===================================================================== */}
          {/* TAB 2: IDENTITY DETAILS */}
          {/* ===================================================================== */}
          <TabsContent value="identity" className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {accountType === 'Personal' ? 'Provide personal identification details.' : 'Provide company identification details.'}
            </p>

            {accountType === 'Personal' ? (
              <div className="space-y-3 border-t pt-4">
                <h4 className="font-medium text-sm">Personal Details</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-sm font-medium">First Name</label>
                    <Input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First name"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Middle Name</label>
                    <Input
                      value={middleName}
                      onChange={(e) => setMiddleName(e.target.value)}
                      placeholder="Middle name"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Last Name</label>
                    <Input
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Last name"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-sm font-medium">Date of Birth</label>
                    <Input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">PAN Number</label>
                    <Input
                      value={pan}
                      onChange={(e) => {
                        setPan(e.target.value.toUpperCase())
                        if (errors.pan) setErrors(prev => ({ ...prev, pan: false }))
                      }}
                      placeholder="e.g., AAAPA5055K"
                      maxLength={10}
                      className={`mt-1 ${errors.pan ? 'border-red-500' : ''}`}
                    />
                    <span className={`text-xs ${errors.pan ? 'text-red-500' : 'text-muted-foreground'}`}>
                      {errors.pan ? 'Must be 10 characters' : '10 characters'}
                    </span>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Aadhar Number</label>
                    <Input
                      value={aadhar}
                      onChange={(e) => setAadhar(e.target.value)}
                      placeholder="12 digit number"
                      maxLength={12}
                      className="mt-1"
                    />
                    <span className="text-xs text-muted-foreground">12 digits</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 border-t pt-4">
                <h4 className="font-medium text-sm">Company Details</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium">Company Name *</label>
                    <Input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Legal company name"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Contact Person</label>
                    <Input
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="Name of contact person"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-sm font-medium">Company PAN</label>
                    <Input
                      value={companyPan}
                      onChange={(e) => {
                        setCompanyPan(e.target.value.toUpperCase())
                        if (errors.companyPan) setErrors(prev => ({ ...prev, companyPan: false }))
                      }}
                      placeholder="10 characters"
                      maxLength={10}
                      className={`mt-1 ${errors.companyPan ? 'border-red-500' : ''}`}
                    />
                    {errors.companyPan && <span className="text-xs text-red-500">Must be 10 characters</span>}
                  </div>
                  <div>
                    <label className="text-sm font-medium">GST Number</label>
                    <Input
                      value={gstNumber}
                      onChange={(e) => {
                        setGstNumber(e.target.value.toUpperCase())
                        if (errors.gstNumber) setErrors(prev => ({ ...prev, gstNumber: false }))
                      }}
                      placeholder="15 characters"
                      maxLength={15}
                      className={`mt-1 ${errors.gstNumber ? 'border-red-500' : ''}`}
                    />
                    {errors.gstNumber && <span className="text-xs text-red-500">Must be 15 characters</span>}
                  </div>
                  <div>
                    <label className="text-sm font-medium">License Number</label>
                    <Input
                      value={licenseNo}
                      onChange={(e) => setLicenseNo(e.target.value)}
                      placeholder="Business license"
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          {/* ===================================================================== */}
          {/* TAB 3: CONTACT & ADDRESS */}
          {/* ===================================================================== */}
          <TabsContent value="contact" className="space-y-4">
            <p className="text-sm text-muted-foreground">Provide contact and address details for communication.</p>
            <div className="space-y-3">
              <h4 className="font-medium text-sm">Address Information</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Address Line 1</label>
                  <Input
                    value={address1}
                    onChange={(e) => setAddress1(e.target.value)}
                    placeholder="Street address"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Address Line 2</label>
                  <Input
                    value={address2}
                    onChange={(e) => setAddress2(e.target.value)}
                    placeholder="Apartment, suite, etc."
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="text-sm font-medium">City</label>
                  <Input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City/Town"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">District</label>
                  <Input
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="District"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">State</label>
                  <Input
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="State/Province"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">PIN Code</label>
                  <Input
                    value={pin}
                    onChange={(e) => {
                      setPin(e.target.value)
                      if (errors.pin) setErrors(prev => ({ ...prev, pin: false }))
                    }}
                    placeholder="6 digits"
                    maxLength={6}
                    className={`mt-1 ${errors.pin ? 'border-red-500' : ''}`}
                  />
                  {errors.pin && <span className="text-xs text-red-500">Must be 6 digits</span>}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="text-sm font-medium">Country</label>
                  <Input
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Country"
                    className="mt-1"
                  />
                </div>
              </div>

              <h4 className="font-medium text-sm mt-4">Contact Information</h4>
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="text-sm font-medium">Mobile 1</label>
                  <Input
                    value={mobile1}
                    onChange={(e) => {
                      setMobile1(e.target.value)
                      if (errors.mobile1) setErrors(prev => ({ ...prev, mobile1: false }))
                    }}
                    placeholder="10 digits"
                    maxLength={10}
                    className={`mt-1 ${errors.mobile1 ? 'border-red-500' : ''}`}
                  />
                  {errors.mobile1 && <span className="text-xs text-red-500">Must be 10 digits</span>}
                </div>
                <div>
                  <label className="text-sm font-medium">Mobile 2</label>
                  <Input
                    value={mobile2}
                    onChange={(e) => {
                      setMobile2(e.target.value)
                      if (errors.mobile2) setErrors(prev => ({ ...prev, mobile2: false }))
                    }}
                    placeholder="10 digits"
                    maxLength={10}
                    className={`mt-1 ${errors.mobile2 ? 'border-red-500' : ''}`}
                  />
                  {errors.mobile2 && <span className="text-xs text-red-500">Must be 10 digits</span>}
                </div>
                <div>
                  <label className="text-sm font-medium">Phone</label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Landline"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Fax</label>
                  <Input
                    value={fax}
                    onChange={(e) => setFax(e.target.value)}
                    placeholder="Fax number"
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="text-sm font-medium">Email Address</label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (errors.email) setErrors(prev => ({ ...prev, email: false }))
                    }}
                    placeholder="email@example.com"
                    className={`mt-1 ${errors.email ? 'border-red-500' : ''}`}
                  />
                  {errors.email && <span className="text-xs text-red-500">Invalid email format</span>}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ===================================================================== */}
          {/* TAB 4: BANKING DETAILS */}
          {/* ===================================================================== */}
          <TabsContent value="banking" className="space-y-4">
            <p className="text-sm text-muted-foreground">Enter bank account details if applicable.</p>
            <div className="space-y-3">
              <h4 className="font-medium text-sm">Bank Account Details</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Bank Name</label>
                  <Input
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g., HDFC Bank"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Branch Name</label>
                  <Input
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    placeholder="Branch location"
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-sm font-medium">Account Number</label>
                  <Input
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="Account number"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">IFSC Code</label>
                  <Input
                    value={ifscCode}
                    onChange={(e) => {
                      setIfscCode(e.target.value.toUpperCase())
                      if (errors.ifscCode) setErrors(prev => ({ ...prev, ifscCode: false }))
                    }}
                    placeholder="11 characters"
                    maxLength={11}
                    className={`mt-1 ${errors.ifscCode ? 'border-red-500' : ''}`}
                  />
                  {errors.ifscCode && <span className="text-xs text-red-500">Must be 11 characters</span>}
                </div>
                <div>
                  <label className="text-sm font-medium">Account Type</label>
                  <select
                    className="w-full h-10 border border-input rounded-md bg-background px-3 mt-1"
                    value={bankAccountType}
                    onChange={(e) => setBankAccountType(e.target.value)}
                  >
                    <option value="Savings">Savings</option>
                    <option value="Current">Current</option>
                    <option value="NRE">NRE</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ===================================================================== */}
          {/* TAB 5: ACCOUNTING & TAX */}
          {/* ===================================================================== */}
          <TabsContent value="accounting" className="space-y-4">
            <p className="text-sm text-muted-foreground">Configure accounting settings, tax details, and business terms.</p>

            <div className="space-y-3">
              <h4 className="font-medium text-sm">Account Settings</h4>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-sm font-medium">Opening Balance</label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      type="number"
                      step="0.01"
                      value={openingBal}
                      onChange={(e) => setOpeningBal(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="flex-1"
                    />
                    <select
                      className="h-10 border border-input rounded-md bg-background px-2"
                      value={isDr ? 'Dr' : 'Cr'}
                      onChange={(e) => setIsDr(e.target.value === 'Dr')}
                    >
                      <option value="Dr">Dr</option>
                      <option value="Cr">Cr</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium">Tally Code</label>
                  <Input
                    value={tallyCode}
                    onChange={(e) => setTallyCode(e.target.value)}
                    placeholder="Optional"
                    className="mt-1"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeFlag}
                      onChange={(e) => setActiveFlag(e.target.checked)}
                      className="h-4 w-4"
                    />
                    Active Account
                  </label>
                </div>
              </div>

              <h4 className="font-medium text-sm mt-4">Tax & GST Information</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">HSN/SAC Code</label>
                  <Input
                    value={hsnSac}
                    onChange={(e) => setHsnSac(e.target.value)}
                    placeholder="For GST classification"
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">GST Tax Rate (%)</label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={gstTax}
                    onChange={(e) => setGstTax(e.target.value ? parseFloat(e.target.value) : '')}
                    placeholder="e.g., 18"
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Tax Type</label>
                  <select
                    className="w-full h-10 border border-input rounded-md bg-background px-3 mt-1"
                    value={taxType}
                    onChange={(e) => setTaxType(e.target.value)}
                  >
                    <option value="">None</option>
                    <option value="G">GST</option>
                    <option value="I">IGST</option>
                    <option value="E">Exempt</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bbRef}
                      onChange={(e) => setBbRef(e.target.checked)}
                      className="h-4 w-4"
                    />
                    Book Beginning Reference
                  </label>
                </div>
              </div>

              <h4 className="font-medium text-sm mt-4">Business Terms & Credit Policy</h4>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-sm font-medium">Credit Days</label>
                  <Input
                    type="number"
                    min="0"
                    value={creditDays}
                    onChange={(e) => setCreditDays(parseInt(e.target.value) || 0)}
                    placeholder="No. of days"
                    className="mt-1"
                  />
                  <span className="text-xs text-muted-foreground">Payment due in days</span>
                </div>
                <div>
                  <label className="text-sm font-medium">Credit Limit (₹)</label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="mt-1"
                  />
                  <span className="text-xs text-muted-foreground">Max credit amount</span>
                </div>
                <div>
                  <label className="text-sm font-medium">Discount (%)</label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="mt-1"
                  />
                  <span className="text-xs text-muted-foreground">Default discount %</span>
                </div>
              </div>

            </div>
          </TabsContent>

          {/* ===================================================================== */}
          {/* TAB 6: REVIEW & SUBMIT */}
          {/* ===================================================================== */}
          <TabsContent value="review" className="space-y-4">
            <p className="text-sm text-muted-foreground">Review all the information before creating the ledger account.</p>

            <div className="space-y-3">
              <div className="bg-blue-50 p-4 rounded-md">
                <h5 className="font-medium text-sm mb-3">Basic Information</h5>
                <div className="text-sm space-y-1">
                  <p><strong>Account Name:</strong> {ledgerName || <span className="text-red-500">(Required)</span>}</p>
                  <p><strong>Account Group:</strong> {groups.find(g => g.id === ledgerGroupId)?.groupName || <span className="text-red-500">(Required)</span>}</p>
                  <p><strong>Account Type:</strong> {accountType}</p>
                </div>
              </div>

              {accountType === 'Personal' && (firstName || lastName || pan || aadhar) && (
                <div className="bg-amber-50 p-4 rounded-md">
                  <h5 className="font-medium text-sm mb-3">Personal Details</h5>
                  <div className="text-sm space-y-1">
                    <p><strong>Name:</strong> {`${firstName} ${middleName} ${lastName}`.trim() || '-'}</p>
                    <p><strong>DOB:</strong> {dob || '-'}</p>
                    <p><strong>PAN:</strong> {pan || '-'}</p>
                    <p><strong>Aadhar:</strong> {aadhar || '-'}</p>
                  </div>
                </div>
              )}

              {accountType === 'Company' && (companyName || companyPan || gstNumber) && (
                <div className="bg-amber-50 p-4 rounded-md">
                  <h5 className="font-medium text-sm mb-3">Company Details</h5>
                  <div className="text-sm space-y-1">
                    <p><strong>Company Name:</strong> {companyName || '-'}</p>
                    <p><strong>Contact Person:</strong> {contactPerson || '-'}</p>
                    <p><strong>PAN:</strong> {companyPan || '-'}</p>
                    <p><strong>GST Number:</strong> {gstNumber || '-'}</p>
                    <p><strong>License:</strong> {licenseNo || '-'}</p>
                  </div>
                </div>
              )}

              {(address1 || city || mobile1 || email) && (
                <div className="bg-green-50 p-4 rounded-md">
                  <h5 className="font-medium text-sm mb-3">Contact Information</h5>
                  <div className="text-sm space-y-1">
                    <p><strong>Address:</strong> {[address1, address2, city, state, pin].filter(Boolean).join(', ') || '-'}</p>
                    <p><strong>Mobile:</strong> {mobile1 || '-'} {mobile2 && `/ ${mobile2}`}</p>
                    <p><strong>Email:</strong> {email || '-'}</p>
                  </div>
                </div>
              )}

              {(bankName || accountNumber) && (
                <div className="bg-purple-50 p-4 rounded-md">
                  <h5 className="font-medium text-sm mb-3">Banking Details</h5>
                  <div className="text-sm space-y-1">
                    <p><strong>Bank:</strong> {bankName || '-'}</p>
                    <p><strong>Account:</strong> {accountNumber || '-'}</p>
                    <p><strong>IFSC:</strong> {ifscCode || '-'}</p>
                  </div>
                </div>
              )}

              <div className="bg-indigo-50 p-4 rounded-md">
                <h5 className="font-medium text-sm mb-3">Accounting & Tax</h5>
                <div className="text-sm space-y-1">
                  <p><strong>Opening Balance:</strong> ₹{openingBal.toFixed(2)} {isDr ? 'Dr' : 'Cr'}</p>
                  <p><strong>HSN/SAC:</strong> {hsnSac || '-'}</p>
                  <p><strong>GST Rate:</strong> {gstTax ? `${gstTax}%` : '-'}</p>
                  <p><strong>Tax Type:</strong> {taxType || 'None'}</p>
                  <p><strong>Credit Terms:</strong> {creditDays} days, Limit: ₹{creditLimit.toFixed(2)}, Discount: {discountPercent}%</p>
                </div>
              </div>
            </div>

            {/* Submit Button - Only on Review Tab */}
            <div className="mt-6 flex justify-end gap-2 pt-4 border-t">
              {onCancel && (
                <Button variant="outline" onClick={onCancel} disabled={isLoading}>
                  Cancel
                </Button>
              )}
              <Button onClick={handleSubmit} disabled={isLoading} className="min-w-[140px]">
                {isLoading ? 'Creating Ledger...' : 'Create Ledger Account'}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}