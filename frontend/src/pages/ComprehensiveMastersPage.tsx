import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'
import { 
  Users, 
  Building2, 
  Package, 
  Plus,
  Search,
  Edit,
  Trash2,
  Save,
  X,
  Truck,
  UserCheck,
  Car,
  Wrench,
  MapPin,
  Settings,
  Database
} from 'lucide-react'

// Master type definitions
interface MasterType {
  id: string
  name: string
  description: string
  icon: string
  color: string
  endpoint: string
  fields: string[]
}

const MASTER_TYPES: MasterType[] = [
  {
    id: 'ledgers',
    name: 'Account Master',
    description: 'Manage ledgers, groups, and cost centers',
    icon: 'Building2',
    color: 'blue',
    endpoint: 'ledgers',
    fields: ['name', 'accountHolderName', 'accountType', 'bankName', 'accountNumber', 'ifscCode', 'currentBalance', 'balanceType']
  },
  {
    id: 'products',
    name: 'Product Master',
    description: 'Manage products, categories, and stock items',
    icon: 'Package',
    color: 'green',
    endpoint: 'products',
    fields: ['name', 'categoryName', 'manufacturerName', 'rate', 'stock', 'unit']
  },
  {
    id: 'manufacturers',
    name: 'Manufacturer Master',
    description: 'Manage product manufacturers and suppliers',
    icon: 'Building2',
    color: 'purple',
    endpoint: 'manufacturers',
    fields: ['manufacturerName', 'phoneNo', 'emailID', 'address1', 'pinCode']
  },
  {
    id: 'consumers',
    name: 'Consumer Master',
    description: 'Manage customers and consumers',
    icon: 'Users',
    color: 'orange',
    endpoint: 'consumers',
    fields: ['name', 'type', 'phone', 'areaName', 'creditLimit']
  },
  {
    id: 'deliveryMen',
    name: 'Delivery Man Master',
    description: 'Manage delivery personnel',
    icon: 'Truck',
    color: 'blue',
    endpoint: 'delivery-men',
    fields: ['name', 'phone', 'areaName', 'commissionRate']
  },
  {
    id: 'agents',
    name: 'Agents Master',
    description: 'Manage sales and collection agents',
    icon: 'UserCheck',
    color: 'green',
    endpoint: 'agents',
    fields: ['name', 'type', 'phone', 'commissionRate', 'areaName']
  },
  {
    id: 'vehicles',
    name: 'Vehicle Master',
    description: 'Manage company vehicles',
    icon: 'Car',
    color: 'red',
    endpoint: 'vehicles',
    fields: ['name', 'type', 'registrationNumber', 'driverName']
  },
  {
    id: 'mechanics',
    name: 'Mechanics Master',
    description: 'Manage maintenance personnel',
    icon: 'Wrench',
    color: 'yellow',
    endpoint: 'mechanics',
    fields: ['name', 'specialization', 'phone', 'hourlyRate']
  },
  {
    id: 'staff',
    name: 'Staff Master',
    description: 'Manage company staff',
    icon: 'Users',
    color: 'indigo',
    endpoint: 'staff',
    fields: ['name', 'role', 'department', 'phone', 'salary']
  },
  {
    id: 'areas',
    name: 'Area Master',
    description: 'Manage delivery areas and zones',
    icon: 'MapPin',
    color: 'pink',
    endpoint: 'areas',
    fields: ['name', 'deliveryCharges', 'parentName']
  }
]

export default function ComprehensiveMastersPage() {
  const { selectedCompany } = useCompany()
  const [selectedMasterType, setSelectedMasterType] = useState<MasterType | null>(null)
  const [masters, setMasters] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [newMaster, setNewMaster] = useState<any>({})
  const [editMaster, setEditMaster] = useState<any>({})
  const [manufacturers, setManufacturers] = useState<any[]>([])

  // Load masters when master type is selected
  const loadMasters = async () => {
    if (!selectedCompany || !selectedMasterType) return

    try {
      setLoading(true)
      const response = await api.get(`/companies/${selectedCompany.id}/${selectedMasterType.endpoint}`)
      if (response.ok) {
        const result = await response.json()
        setMasters(result.data || [])
      }
    } catch (error) {
      console.error('Failed to load masters:', error)
    } finally {
      setLoading(false)
    }
  }

  // Load manufacturers for product form
  const loadManufacturers = async () => {
    if (!selectedCompany) return

    try {
      const response = await api.get(`/companies/${selectedCompany.id}/manufacturers`)
      if (response.ok) {
        const result = await response.json()
        setManufacturers(result.data || [])
      }
    } catch (error) {
      console.error('Failed to load manufacturers:', error)
    }
  }

  useEffect(() => {
    if (selectedMasterType) {
      loadMasters()
    }
    // Load manufacturers when component mounts or company changes
    if (selectedCompany) {
      loadManufacturers()
    }
  }, [selectedCompany, selectedMasterType])

  // Handle adding new master
  const handleAdd = async () => {
    if (!selectedCompany || !selectedMasterType) return

    // Validate required fields
    if (!newMaster.name && !newMaster.manufacturerName) {
      alert('Name is required')
      return
    }

    // Product-specific validation
    if (selectedMasterType.id === 'products') {
      if (!newMaster.categoryName) {
        alert('Category Name is required for products')
        return
      }
      if (!newMaster.manufacturerId) {
        alert('Manufacturer is required for products')
        return
      }
      if (!newMaster.unit) {
        alert('Unit is required for products')
        return
      }
      if (!newMaster.rate && newMaster.rate !== 0) {
        alert('Rate is required for products')
        return
      }
      if (!newMaster.stock && newMaster.stock !== 0) {
        alert('Current Stock is required for products')
        return
      }
      if (!newMaster.minStock && newMaster.minStock !== 0) {
        alert('Min Stock is required for products')
        return
      }
      if (!newMaster.maxStock && newMaster.maxStock !== 0) {
        alert('Max Stock is required for products')
        return
      }
    }

    // Ledger-specific validation
    if (selectedMasterType.id === 'ledgers') {
      if (!newMaster.accountHolderName) {
        alert('Account Holder Name is required for ledgers')
        return
      }
      if (!newMaster.accountType) {
        alert('Account Type is required for ledgers')
        return
      }
      if (!newMaster.bankName) {
        alert('Bank Name is required for ledgers')
        return
      }
      if (!newMaster.accountNumber) {
        alert('Account Number is required for ledgers')
        return
      }
      if (!newMaster.ifscCode) {
        alert('IFSC Code is required for ledgers')
        return
      }
      // Validate IFSC code format (4 letters + 7 characters)
      if (newMaster.ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(newMaster.ifscCode)) {
        alert('IFSC Code must be in format: ABCD0123456')
        return
      }
      // Validate mobile number if provided
      if (newMaster.mobileNumber && !/^[0-9]{10}$/.test(newMaster.mobileNumber)) {
        alert('Mobile number must be 10 digits')
        return
      }
      // Validate PAN number if provided
      if (newMaster.panNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(newMaster.panNumber)) {
        alert('PAN number must be in format: ABCDE1234F')
        return
      }
    }

    try {
      // Filter out empty strings, null, and undefined values
      const cleanData = Object.entries({ ...newMaster, isActive: true })
        .filter(([_, value]) => value !== '' && value !== null && value !== undefined)
        .reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {})

      console.log('Creating master:', {
        endpoint: selectedMasterType.endpoint,
        data: cleanData
      })

      const response = await api.post(`/companies/${selectedCompany.id}/${selectedMasterType.endpoint}`, cleanData)

      console.log('Response status:', response.status)
      console.log('Response ok:', response.ok)

      if (response.ok) {
        await loadMasters()
        setNewMaster({})
        setIsAdding(false)
        alert(`${selectedMasterType.name} created successfully!`)
      } else {
        const errorText = await response.text()
        console.error('Error response:', errorText)
        alert(`Failed to create master: ${errorText}`)
      }
    } catch (error) {
      console.error('Failed to create master:', error)
      alert(`Failed to create master: ${error}`)
    }
  }

  // Handle editing master
  const handleEdit = async (id: string) => {
    if (!selectedCompany || !selectedMasterType) return

    try {
      const response = await api.put(`/companies/${selectedCompany.id}/masters/${selectedMasterType.id}/${id}`, editMaster)

      if (response.ok) {
        await loadMasters()
        setEditingId(null)
        setEditMaster({})
        alert(`${selectedMasterType.name} updated successfully!`)
      } else {
        const errorText = await response.text()
        console.error('Edit error response:', errorText)
        alert(`Failed to update master: ${errorText}`)
      }
    } catch (error) {
      console.error('Failed to update master:', error)
      alert(`Failed to update master: ${error}`)
    }
  }

  // Handle deleting master
  const handleDelete = async (id: string) => {
    if (!selectedCompany || !selectedMasterType) return
    if (!confirm('Are you sure you want to delete this master?')) return

    try {
      const response = await api.delete(`/companies/${selectedCompany.id}/masters/${selectedMasterType.id}/${id}`)

      if (response.ok) {
        await loadMasters()
        alert(`${selectedMasterType.name} deleted successfully!`)
      } else {
        const errorText = await response.text()
        console.error('Delete error response:', errorText)
        alert(`Failed to delete master: ${errorText}`)
      }
    } catch (error) {
      console.error('Failed to delete master:', error)
      alert(`Failed to delete master: ${error}`)
    }
  }

  // Get icon component
  const getIcon = (iconName: string) => {
    const icons: { [key: string]: any } = {
      Building2, Package, Users, Truck, UserCheck, Car, Wrench, MapPin, Settings, Database
    }
    const IconComponent = icons[iconName] || Database
    return <IconComponent className="h-5 w-5" />
  }

  // Filter masters based on search
  const filteredMasters = masters.filter(master =>
    master.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    master.manufacturerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    master.code?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (!selectedCompany) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6">
            <p className="text-center text-muted-foreground">Please select a company first</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Master Data Management</h1>
          <p className="text-muted-foreground">Manage all your business master data</p>
        </div>
      </div>

      {!selectedMasterType ? (
        // Master Type Selection
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MASTER_TYPES.map((masterType) => (
            <Card 
              key={masterType.id} 
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => setSelectedMasterType(masterType)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg bg-${masterType.color}-100 text-${masterType.color}-600`}>
                    {getIcon(masterType.icon)}
                  </div>
                  <div>
                    <CardTitle className="text-lg">{masterType.name}</CardTitle>
                    <CardDescription className="text-sm">{masterType.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : (
        // Master Data Management
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                onClick={() => setSelectedMasterType(null)}
                className="flex items-center space-x-2"
              >
                <X className="h-4 w-4" />
                <span>Back</span>
              </Button>
              <div>
                <h2 className="text-2xl font-bold">{selectedMasterType.name}</h2>
                <p className="text-muted-foreground">{selectedMasterType.description}</p>
              </div>
            </div>
            <Button onClick={() => setIsAdding(true)} className="flex items-center space-x-2">
              <Plus className="h-4 w-4" />
              <span>Add {selectedMasterType.name.split(' ')[0]}</span>
            </Button>
          </div>

          {/* Search */}
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder={`Search ${selectedMasterType.name.toLowerCase()}...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Add Form */}
          {isAdding && (
            <Card>
              <CardHeader>
                <CardTitle>Add New {selectedMasterType.name.split(' ')[0]}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Name *</label>
                    <Input
                      value={newMaster.name || ''}
                      onChange={(e) => setNewMaster({...newMaster, name: e.target.value})}
                      placeholder="Enter name"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Code</label>
                    <Input
                      value={newMaster.code || ''}
                      onChange={(e) => setNewMaster({...newMaster, code: e.target.value})}
                      placeholder="Enter code"
                    />
                  </div>
                  {/* Add more fields based on master type */}
                  {selectedMasterType.id === 'products' && (
                    <>
                      <div>
                        <label className="text-sm font-medium">Category Name *</label>
                        <Input
                          value={newMaster.categoryName || ''}
                          onChange={(e) => setNewMaster({...newMaster, categoryName: e.target.value, categoryId: 'temp-category-id'})}
                          placeholder="Enter category name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Manufacturer *</label>
                        <select
                          className="w-full h-10 px-3 border border-input rounded-md bg-background"
                          value={newMaster.manufacturerId || ''}
                          onChange={(e) => setNewMaster({...newMaster, manufacturerId: e.target.value})}
                        >
                          <option value="">Select Manufacturer</option>
                          {manufacturers.map((manufacturer) => (
                            <option key={manufacturer.id} value={manufacturer.id}>
                              {manufacturer.name} ({manufacturer.companyType || 'Manufacturer'})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Unit *</label>
                        <Input
                          value={newMaster.unit || ''}
                          onChange={(e) => setNewMaster({...newMaster, unit: e.target.value})}
                          placeholder="Enter unit (e.g., kg, pcs, liters)"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Rate *</label>
                        <Input
                          type="number"
                          step="0.01"
                          value={newMaster.rate || ''}
                          onChange={(e) => setNewMaster({...newMaster, rate: parseFloat(e.target.value) || 0})}
                          placeholder="Enter rate"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Current Stock *</label>
                        <Input
                          type="number"
                          value={newMaster.stock || ''}
                          onChange={(e) => setNewMaster({...newMaster, stock: parseInt(e.target.value) || 0})}
                          placeholder="Enter current stock"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Min Stock *</label>
                        <Input
                          type="number"
                          value={newMaster.minStock || ''}
                          onChange={(e) => setNewMaster({...newMaster, minStock: parseInt(e.target.value) || 0})}
                          placeholder="Enter minimum stock"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Max Stock *</label>
                        <Input
                          type="number"
                          value={newMaster.maxStock || ''}
                          onChange={(e) => setNewMaster({...newMaster, maxStock: parseInt(e.target.value) || 0})}
                          placeholder="Enter maximum stock"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">HSN Code</label>
                        <Input
                          value={newMaster.hsnCode || ''}
                          onChange={(e) => setNewMaster({...newMaster, hsnCode: e.target.value})}
                          placeholder="Enter HSN code"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Description</label>
                        <Input
                          value={newMaster.description || ''}
                          onChange={(e) => setNewMaster({...newMaster, description: e.target.value})}
                          placeholder="Enter description"
                        />
                      </div>
                    </>
                  )}
                  {selectedMasterType.id === 'ledgers' && (
                    <>
                      <div>
                        <label className="text-sm font-medium">Account Holder Name *</label>
                        <Input
                          value={newMaster.accountHolderName || ''}
                          onChange={(e) => setNewMaster({...newMaster, accountHolderName: e.target.value})}
                          placeholder="Enter account holder name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Description</label>
                        <Input
                          value={newMaster.description || ''}
                          onChange={(e) => setNewMaster({...newMaster, description: e.target.value})}
                          placeholder="Enter description"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Account Type *</label>
                        <select
                          className="w-full h-10 px-3 border border-input rounded-md bg-background"
                          value={newMaster.accountType || 'Savings'}
                          onChange={(e) => setNewMaster({...newMaster, accountType: e.target.value})}
                        >
                          <option value="Savings">Savings</option>
                          <option value="Current">Current</option>
                          <option value="Fixed Deposit">Fixed Deposit</option>
                          <option value="Recurring Deposit">Recurring Deposit</option>
                          <option value="Credit Card">Credit Card</option>
                          <option value="Loan">Loan</option>
                          <option value="Investment">Investment</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Bank Name *</label>
                        <Input
                          value={newMaster.bankName || ''}
                          onChange={(e) => setNewMaster({...newMaster, bankName: e.target.value})}
                          placeholder="Enter bank name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Account Number *</label>
                        <Input
                          value={newMaster.accountNumber || ''}
                          onChange={(e) => setNewMaster({...newMaster, accountNumber: e.target.value})}
                          placeholder="Enter account number"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">IFSC Code *</label>
                        <Input
                          value={newMaster.ifscCode || ''}
                          onChange={(e) => setNewMaster({...newMaster, ifscCode: e.target.value.toUpperCase()})}
                          placeholder="Enter IFSC code"
                          maxLength={11}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Registered Mobile Number</label>
                        <Input
                          value={newMaster.mobileNumber || ''}
                          onChange={(e) => setNewMaster({...newMaster, mobileNumber: e.target.value})}
                          placeholder="Enter mobile number"
                          maxLength={10}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Email Address</label>
                        <Input
                          type="email"
                          value={newMaster.email || ''}
                          onChange={(e) => setNewMaster({...newMaster, email: e.target.value})}
                          placeholder="Enter email address"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Address</label>
                        <Input
                          value={newMaster.address || ''}
                          onChange={(e) => setNewMaster({...newMaster, address: e.target.value})}
                          placeholder="Enter address"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Opening Balance</label>
                        <Input
                          type="number"
                          step="0.01"
                          value={newMaster.openingBalance || ''}
                          onChange={(e) => setNewMaster({...newMaster, openingBalance: parseFloat(e.target.value) || 0})}
                          placeholder="Enter opening balance"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Balance Type</label>
                        <select
                          className="w-full h-10 px-3 border border-input rounded-md bg-background"
                          value={newMaster.balanceType || 'Dr'}
                          onChange={(e) => setNewMaster({...newMaster, balanceType: e.target.value})}
                        >
                          <option value="Dr">Debit (Dr)</option>
                          <option value="Cr">Credit (Cr)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">PAN Number</label>
                        <Input
                          value={newMaster.panNumber || ''}
                          onChange={(e) => setNewMaster({...newMaster, panNumber: e.target.value.toUpperCase()})}
                          placeholder="Enter PAN number"
                          maxLength={10}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">GSTIN</label>
                        <Input
                          value={newMaster.gstin || ''}
                          onChange={(e) => setNewMaster({...newMaster, gstin: e.target.value.toUpperCase()})}
                          placeholder="Enter GSTIN"
                          maxLength={15}
                        />
                      </div>
                    </>
                  )}
                  {selectedMasterType.id === 'consumers' && (
                    <>
                      <div>
                        <label className="text-sm font-medium">Type</label>
                        <select
                          className="w-full h-10 px-3 border border-input rounded-md bg-background"
                          value={newMaster.type || 'Individual'}
                          onChange={(e) => setNewMaster({...newMaster, type: e.target.value})}
                        >
                          <option value="Individual">Individual</option>
                          <option value="Business">Business</option>
                          <option value="Institution">Institution</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Phone</label>
                        <Input
                          value={newMaster.phone || ''}
                          onChange={(e) => setNewMaster({...newMaster, phone: e.target.value})}
                          placeholder="Enter phone"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Email</label>
                        <Input
                          type="email"
                          value={newMaster.email || ''}
                          onChange={(e) => setNewMaster({...newMaster, email: e.target.value})}
                          placeholder="Enter email"
                        />
                      </div>
                    </>
                  )}
                  {selectedMasterType.id === 'manufacturers' && (
                    <>
                      <div className="col-span-2">
                        <label className="text-sm font-medium">Manufacturer Name *</label>
                        <Input
                          value={newMaster.manufacturerName || ''}
                          onChange={(e) => setNewMaster({...newMaster, manufacturerName: e.target.value})}
                          placeholder="Enter manufacturer name (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Address Line 1</label>
                        <Input
                          value={newMaster.address1 || ''}
                          onChange={(e) => setNewMaster({...newMaster, address1: e.target.value})}
                          placeholder="Enter address line 1 (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Address Line 2</label>
                        <Input
                          value={newMaster.address2 || ''}
                          onChange={(e) => setNewMaster({...newMaster, address2: e.target.value})}
                          placeholder="Enter address line 2 (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Address Line 3</label>
                        <Input
                          value={newMaster.address3 || ''}
                          onChange={(e) => setNewMaster({...newMaster, address3: e.target.value})}
                          placeholder="Enter address line 3 (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Pin Code</label>
                        <Input
                          value={newMaster.pinCode || ''}
                          onChange={(e) => setNewMaster({...newMaster, pinCode: e.target.value})}
                          placeholder="Enter pin code (max 6 chars)"
                          maxLength={6}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Phone Number</label>
                        <Input
                          value={newMaster.phoneNo || ''}
                          onChange={(e) => setNewMaster({...newMaster, phoneNo: e.target.value})}
                          placeholder="Enter phone number (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">FAX Number</label>
                        <Input
                          value={newMaster.faxNo || ''}
                          onChange={(e) => setNewMaster({...newMaster, faxNo: e.target.value})}
                          placeholder="Enter fax number (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="text-sm font-medium">Email ID</label>
                        <Input
                          type="email"
                          value={newMaster.emailID || ''}
                          onChange={(e) => setNewMaster({...newMaster, emailID: e.target.value})}
                          placeholder="Enter email address (max 200 chars)"
                          maxLength={200}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Active Status</label>
                        <select
                          className="w-full h-10 px-3 border border-input rounded-md bg-background"
                          value={newMaster.activeFlag || 'Y'}
                          onChange={(e) => setNewMaster({...newMaster, activeFlag: e.target.value})}
                        >
                          <option value="Y">Active (Y)</option>
                          <option value="N">Inactive (N)</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>
                <div className="flex space-x-2">
                  <Button onClick={handleAdd} className="flex items-center space-x-2">
                    <Save className="h-4 w-4" />
                    <span>Save</span>
                  </Button>
                  <Button variant="outline" onClick={() => {
                    setIsAdding(false)
                    setNewMaster({})
                  }}>
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Edit Form */}
          {editingId && (
            <Card>
              <CardHeader>
                <CardTitle>Edit {selectedMasterType.name.split(' ')[0]}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedMasterType.id !== 'manufacturers' && (
                    <>
                      <div>
                        <label className="text-sm font-medium">Name *</label>
                        <Input
                          value={editMaster.name || ''}
                          onChange={(e) => setEditMaster({...editMaster, name: e.target.value})}
                          placeholder="Enter name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Code</label>
                        <Input
                          value={editMaster.code || ''}
                          onChange={(e) => setEditMaster({...editMaster, code: e.target.value})}
                          placeholder="Enter code"
                        />
                      </div>
                    </>
                  )}
                  {/* Add more fields based on master type - same as add form */}
                  {selectedMasterType.id === 'manufacturers' && (
                    <>
                      <div className="col-span-2">
                        <label className="text-sm font-medium">Manufacturer Name *</label>
                        <Input
                          value={editMaster.manufacturerName || ''}
                          onChange={(e) => setEditMaster({...editMaster, manufacturerName: e.target.value})}
                          placeholder="Enter manufacturer name (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Address Line 1</label>
                        <Input
                          value={editMaster.address1 || ''}
                          onChange={(e) => setEditMaster({...editMaster, address1: e.target.value})}
                          placeholder="Enter address line 1 (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Address Line 2</label>
                        <Input
                          value={editMaster.address2 || ''}
                          onChange={(e) => setEditMaster({...editMaster, address2: e.target.value})}
                          placeholder="Enter address line 2 (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Address Line 3</label>
                        <Input
                          value={editMaster.address3 || ''}
                          onChange={(e) => setEditMaster({...editMaster, address3: e.target.value})}
                          placeholder="Enter address line 3 (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Pin Code</label>
                        <Input
                          value={editMaster.pinCode || ''}
                          onChange={(e) => setEditMaster({...editMaster, pinCode: e.target.value})}
                          placeholder="Enter pin code (max 6 chars)"
                          maxLength={6}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Phone Number</label>
                        <Input
                          value={editMaster.phoneNo || ''}
                          onChange={(e) => setEditMaster({...editMaster, phoneNo: e.target.value})}
                          placeholder="Enter phone number (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">FAX Number</label>
                        <Input
                          value={editMaster.faxNo || ''}
                          onChange={(e) => setEditMaster({...editMaster, faxNo: e.target.value})}
                          placeholder="Enter fax number (max 50 chars)"
                          maxLength={50}
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="text-sm font-medium">Email ID</label>
                        <Input
                          type="email"
                          value={editMaster.emailID || ''}
                          onChange={(e) => setEditMaster({...editMaster, emailID: e.target.value})}
                          placeholder="Enter email address (max 200 chars)"
                          maxLength={200}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Active Status</label>
                        <select
                          className="w-full h-10 px-3 border border-input rounded-md bg-background"
                          value={editMaster.activeFlag || 'Y'}
                          onChange={(e) => setEditMaster({...editMaster, activeFlag: e.target.value})}
                        >
                          <option value="Y">Active (Y)</option>
                          <option value="N">Inactive (N)</option>
                        </select>
                      </div>
                    </>
                  )}
                  {selectedMasterType.id === 'ledgers' && (
                    <>
                      <div>
                        <label className="text-sm font-medium">Account Holder Name *</label>
                        <Input
                          value={editMaster.accountHolderName || ''}
                          onChange={(e) => setEditMaster({...editMaster, accountHolderName: e.target.value})}
                          placeholder="Enter account holder name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Description</label>
                        <Input
                          value={editMaster.description || ''}
                          onChange={(e) => setEditMaster({...editMaster, description: e.target.value})}
                          placeholder="Enter description"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Account Type *</label>
                        <select
                          className="w-full h-10 px-3 border border-input rounded-md bg-background"
                          value={editMaster.accountType || 'Savings'}
                          onChange={(e) => setEditMaster({...editMaster, accountType: e.target.value})}
                        >
                          <option value="Savings">Savings</option>
                          <option value="Current">Current</option>
                          <option value="Fixed Deposit">Fixed Deposit</option>
                          <option value="Recurring Deposit">Recurring Deposit</option>
                          <option value="Credit Card">Credit Card</option>
                          <option value="Loan">Loan</option>
                          <option value="Investment">Investment</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Bank Name *</label>
                        <Input
                          value={editMaster.bankName || ''}
                          onChange={(e) => setEditMaster({...editMaster, bankName: e.target.value})}
                          placeholder="Enter bank name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Account Number *</label>
                        <Input
                          value={editMaster.accountNumber || ''}
                          onChange={(e) => setEditMaster({...editMaster, accountNumber: e.target.value})}
                          placeholder="Enter account number"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">IFSC Code *</label>
                        <Input
                          value={editMaster.ifscCode || ''}
                          onChange={(e) => setEditMaster({...editMaster, ifscCode: e.target.value.toUpperCase()})}
                          placeholder="Enter IFSC code"
                          maxLength={11}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Registered Mobile Number</label>
                        <Input
                          value={editMaster.mobileNumber || ''}
                          onChange={(e) => setEditMaster({...editMaster, mobileNumber: e.target.value})}
                          placeholder="Enter mobile number"
                          maxLength={10}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Email Address</label>
                        <Input
                          type="email"
                          value={editMaster.email || ''}
                          onChange={(e) => setEditMaster({...editMaster, email: e.target.value})}
                          placeholder="Enter email address"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Address</label>
                        <Input
                          value={editMaster.address || ''}
                          onChange={(e) => setEditMaster({...editMaster, address: e.target.value})}
                          placeholder="Enter address"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Opening Balance</label>
                        <Input
                          type="number"
                          step="0.01"
                          value={editMaster.openingBalance || ''}
                          onChange={(e) => setEditMaster({...editMaster, openingBalance: parseFloat(e.target.value) || 0})}
                          placeholder="Enter opening balance"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Balance Type</label>
                        <select
                          className="w-full h-10 px-3 border border-input rounded-md bg-background"
                          value={editMaster.balanceType || 'Dr'}
                          onChange={(e) => setEditMaster({...editMaster, balanceType: e.target.value})}
                        >
                          <option value="Dr">Debit (Dr)</option>
                          <option value="Cr">Credit (Cr)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">PAN Number</label>
                        <Input
                          value={editMaster.panNumber || ''}
                          onChange={(e) => setEditMaster({...editMaster, panNumber: e.target.value.toUpperCase()})}
                          placeholder="Enter PAN number"
                          maxLength={10}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">GSTIN</label>
                        <Input
                          value={editMaster.gstin || ''}
                          onChange={(e) => setEditMaster({...editMaster, gstin: e.target.value.toUpperCase()})}
                          placeholder="Enter GSTIN"
                          maxLength={15}
                        />
                      </div>
                    </>
                  )}
                </div>
                <div className="flex space-x-2">
                  <Button onClick={() => handleEdit(editingId)} className="flex items-center space-x-2">
                    <Save className="h-4 w-4" />
                    <span>Update</span>
                  </Button>
                  <Button variant="outline" onClick={() => {
                    setEditingId(null)
                    setEditMaster({})
                  }}>
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Masters List */}
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="mt-2 text-muted-foreground">Loading...</p>
              </div>
            ) : filteredMasters.length === 0 ? (
              <Card>
                <CardContent className="p-6">
                  <p className="text-center text-muted-foreground">No {selectedMasterType.name.toLowerCase()} found</p>
                </CardContent>
              </Card>
            ) : (
              filteredMasters.map((master) => (
                <Card key={master.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4">
                          <div>
                            <h3 className="font-medium">{master.name || master.manufacturerName}</h3>
                            {master.code && (
                              <p className="text-sm text-muted-foreground">Code: {master.code}</p>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {selectedMasterType.fields.map((field) => {
                              const value = master[field]
                              if (!value || value === '') return null
                              // Display active flag properly
                              const displayValue = field === 'activeFlag' ? (value === 'Y' ? 'Active' : 'Inactive') : value
                              return (
                                <span key={field} className="text-xs bg-muted px-2 py-1 rounded">
                                  {field}: {typeof displayValue === 'number' ? displayValue.toLocaleString() : displayValue}
                                </span>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingId(master.id)
                            setEditMaster({...master})
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(master.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
