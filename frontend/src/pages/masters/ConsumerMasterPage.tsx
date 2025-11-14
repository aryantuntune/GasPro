import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'
import { FileUp, Plus, Pencil, Trash2, X, Search } from 'lucide-react'

interface Consumer {
  id: number
  name: string
  consumerCode: number
  areaId?: string
  agentId?: number
  addressLine1?: string
  addressLine2?: string
  addressLine3?: string
  pinCode?: number
  taluka?: string
  mobileNo?: string
  residencePhoneNo?: string
  officePhoneNo?: string
  email?: string
  packageCode?: string
  packageCodeDescription?: string
  cylinderQuantity?: number
  cylinderDepositAmount?: number
  regulatorCode?: string
  regulatorCodeDescription?: string
  regulatorQuantity?: number
  regulatorDepositAmount?: number
  typeOfConnection?: string
  natureOfConnection?: string
  additionalCylinderQty?: number
  depositAmount?: number
  avgMonthlyConsumption?: number
  ekycFlag?: string
  ekycDate?: string
  discountPercentage?: number
  discountAmount?: number
  gstNumber?: string
  vattin?: string
  cstNo?: string
  licenceNo?: string
  consumerGroup?: string
  consType?: string
}

export default function ConsumerMasterPage() {
  const { selectedCompany } = useCompany()
  const navigate = useNavigate()

  const [consumers, setConsumers] = useState<Consumer[]>([])
  const [filteredConsumers, setFilteredConsumers] = useState<Consumer[]>([])
  const [areas, setAreas] = useState<Array<{ id: string; name: string }>>([])
  const [agents, setAgents] = useState<Array<{ id: number; name: string }>>([])

  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 50

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingConsumer, setEditingConsumer] = useState<Consumer | null>(null)
  const [activeTab, setActiveTab] = useState('basic')

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    areaId: '',
    agentId: '',
    addressLine1: '',
    addressLine2: '',
    addressLine3: '',
    pinCode: '',
    taluka: '',
    mobileNo: '',
    residencePhoneNo: '',
    officePhoneNo: '',
    email: '',
    packageCode: '',
    packageCodeDescription: '',
    cylinderQuantity: '',
    cylinderDepositAmount: '',
    regulatorCode: '',
    regulatorCodeDescription: '',
    regulatorQuantity: '',
    regulatorDepositAmount: '',
    typeOfConnection: '',
    natureOfConnection: '',
    additionalCylinderQty: '',
    depositAmount: '',
    avgMonthlyConsumption: '',
    ekycFlag: '',
    ekycDate: '',
    discountPercentage: '',
    discountAmount: '',
    gstNumber: '',
    vattin: '',
    cstNo: '',
    licenceNo: '',
    consumerGroup: '',
    consType: ''
  })

  useEffect(() => {
    loadConsumers()
    loadAreas()
    loadAgents()
  }, [selectedCompany])

  useEffect(() => {
    // Filter consumers based on search
    if (!searchTerm.trim()) {
      setFilteredConsumers(consumers)
    } else {
      const term = searchTerm.toLowerCase()
      setFilteredConsumers(
        consumers.filter(
          (c) =>
            c.name?.toLowerCase().includes(term) ||
            c.consumerCode?.toString().includes(term) ||
            c.mobileNo?.includes(term) ||
            c.addressLine1?.toLowerCase().includes(term)
        )
      )
    }
    setCurrentPage(1)
  }, [searchTerm, consumers])

  const loadConsumers = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/consumers`)
    if (res.ok) {
      const json = await res.json()
      setConsumers(json.data || [])
    }
  }

  const loadAreas = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/areas`)
    if (res.ok) {
      const json = await res.json()
      setAreas(
        (json.data || []).map((a: any) => ({
          id: a.id || a.AreaID,
          name: a.name || a.areaName || a.AreaName
        }))
      )
    }
  }

  const loadAgents = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/agents`)
    if (res.ok) {
      const json = await res.json()
      setAgents(
        (json.data || []).map((a: any) => ({
          id: a.id || a.AgentID,
          name: a.name || a.agentName || a.AgentName
        }))
      )
    }
  }

  const openCreateModal = () => {
    setEditingConsumer(null)
    setFormData({
      name: '',
      areaId: '',
      agentId: '',
      addressLine1: '',
      addressLine2: '',
      addressLine3: '',
      pinCode: '',
      taluka: '',
      mobileNo: '',
      residencePhoneNo: '',
      officePhoneNo: '',
      email: '',
      packageCode: '',
      packageCodeDescription: '',
      cylinderQuantity: '',
      cylinderDepositAmount: '',
      regulatorCode: '',
      regulatorCodeDescription: '',
      regulatorQuantity: '',
      regulatorDepositAmount: '',
      typeOfConnection: '',
      natureOfConnection: '',
      additionalCylinderQty: '',
      depositAmount: '',
      avgMonthlyConsumption: '',
      ekycFlag: '',
      ekycDate: '',
      discountPercentage: '',
      discountAmount: '',
      gstNumber: '',
      vattin: '',
      cstNo: '',
      licenceNo: '',
      consumerGroup: '',
      consType: ''
    })
    setActiveTab('basic')
    setIsModalOpen(true)
  }

  const openEditModal = (consumer: Consumer) => {
    setEditingConsumer(consumer)
    setFormData({
      name: consumer.name || '',
      areaId: consumer.areaId || '',
      agentId: consumer.agentId?.toString() || '',
      addressLine1: consumer.addressLine1 || '',
      addressLine2: consumer.addressLine2 || '',
      addressLine3: consumer.addressLine3 || '',
      pinCode: consumer.pinCode?.toString() || '',
      taluka: consumer.taluka || '',
      mobileNo: consumer.mobileNo || '',
      residencePhoneNo: consumer.residencePhoneNo || '',
      officePhoneNo: consumer.officePhoneNo || '',
      email: consumer.email || '',
      packageCode: consumer.packageCode || '',
      packageCodeDescription: consumer.packageCodeDescription || '',
      cylinderQuantity: consumer.cylinderQuantity?.toString() || '',
      cylinderDepositAmount: consumer.cylinderDepositAmount?.toString() || '',
      regulatorCode: consumer.regulatorCode || '',
      regulatorCodeDescription: consumer.regulatorCodeDescription || '',
      regulatorQuantity: consumer.regulatorQuantity?.toString() || '',
      regulatorDepositAmount: consumer.regulatorDepositAmount?.toString() || '',
      typeOfConnection: consumer.typeOfConnection || '',
      natureOfConnection: consumer.natureOfConnection || '',
      additionalCylinderQty: consumer.additionalCylinderQty?.toString() || '',
      depositAmount: consumer.depositAmount?.toString() || '',
      avgMonthlyConsumption: consumer.avgMonthlyConsumption?.toString() || '',
      ekycFlag: consumer.ekycFlag || '',
      ekycDate: consumer.ekycDate || '',
      discountPercentage: consumer.discountPercentage?.toString() || '',
      discountAmount: consumer.discountAmount?.toString() || '',
      gstNumber: consumer.gstNumber || '',
      vattin: consumer.vattin || '',
      cstNo: consumer.cstNo || '',
      licenceNo: consumer.licenceNo || '',
      consumerGroup: consumer.consumerGroup || '',
      consType: consumer.consType || ''
    })
    setActiveTab('basic')
    setIsModalOpen(true)
  }

  const handleSubmit = async () => {
    if (!selectedCompany) return
    if (!formData.name) {
      alert('Consumer name is required')
      return
    }

    const payload = {
      name: formData.name,
      areaId: formData.areaId || null,
      agentId: formData.agentId ? Number(formData.agentId) : null,
      addressLine1: formData.addressLine1 || null,
      addressLine2: formData.addressLine2 || null,
      addressLine3: formData.addressLine3 || null,
      pinCode: formData.pinCode || null,
      taluka: formData.taluka || null,
      mobileNo: formData.mobileNo || null,
      residencePhoneNo: formData.residencePhoneNo || null,
      officePhoneNo: formData.officePhoneNo || null,
      email: formData.email || null,
      packageCode: formData.packageCode || null,
      packageCodeDescription: formData.packageCodeDescription || null,
      cylinderQuantity: formData.cylinderQuantity ? Number(formData.cylinderQuantity) : null,
      cylinderDepositAmount: formData.cylinderDepositAmount ? Number(formData.cylinderDepositAmount) : null,
      regulatorCode: formData.regulatorCode || null,
      regulatorCodeDescription: formData.regulatorCodeDescription || null,
      regulatorQuantity: formData.regulatorQuantity ? Number(formData.regulatorQuantity) : null,
      regulatorDepositAmount: formData.regulatorDepositAmount ? Number(formData.regulatorDepositAmount) : null,
      typeOfConnection: formData.typeOfConnection || null,
      natureOfConnection: formData.natureOfConnection || null,
      additionalCylinderQty: formData.additionalCylinderQty ? Number(formData.additionalCylinderQty) : null,
      depositAmount: formData.depositAmount ? Number(formData.depositAmount) : null,
      avgMonthlyConsumption: formData.avgMonthlyConsumption ? Number(formData.avgMonthlyConsumption) : null,
      ekycFlag: formData.ekycFlag || null,
      ekycDate: formData.ekycDate || null,
      discountPercentage: formData.discountPercentage ? Number(formData.discountPercentage) : null,
      discountAmount: formData.discountAmount ? Number(formData.discountAmount) : null,
      gstNumber: formData.gstNumber || null,
      vattin: formData.vattin || null,
      cstNo: formData.cstNo || null,
      licenceNo: formData.licenceNo || null,
      consumerGroup: formData.consumerGroup || null,
      consType: formData.consType || null
    }

    if (editingConsumer) {
      const res = await api.put(`/companies/${selectedCompany.id}/consumers/${editingConsumer.id}`, payload)
      if (res.ok) {
        setIsModalOpen(false)
        await loadConsumers()
      } else {
        alert('Failed to update consumer')
      }
    } else {
      const res = await api.post(`/companies/${selectedCompany.id}/consumers`, payload)
      if (res.ok) {
        setIsModalOpen(false)
        await loadConsumers()
      } else {
        alert('Failed to create consumer')
      }
    }
  }

  const handleDelete = async (consumer: Consumer) => {
    if (!selectedCompany) return
    if (!confirm(`Delete consumer "${consumer.name}"?`)) return

    const res = await api.delete(`/companies/${selectedCompany.id}/consumers/${consumer.id}`)
    if (res.ok) {
      await loadConsumers()
    } else {
      alert('Failed to delete consumer')
    }
  }

  const handleDeleteAll = async () => {
    if (!selectedCompany) return
    if (!confirm('Delete ALL consumers? This cannot be undone.')) return

    const res = await api.delete(`/companies/${selectedCompany.id}/consumers`)
    if (res.ok) {
      await loadConsumers()
    } else {
      alert('Failed to delete all consumers (admin only)')
    }
  }

  // Pagination
  const totalPages = Math.ceil(filteredConsumers.length / itemsPerPage)
  const paginatedConsumers = filteredConsumers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Consumer Master</h2>
        <div className="flex gap-2">
          <Button variant="default" onClick={() => navigate('/masters/consumers/import')}>
            <FileUp className="h-4 w-4 mr-2" />
            Import Consumers
          </Button>
          <Button variant="outline" onClick={openCreateModal}>
            <Plus className="h-4 w-4 mr-2" />
            Add Consumer
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Consumers ({filteredConsumers.length})</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search consumers..."
                  className="pl-9 w-64"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="destructive" size="sm" onClick={handleDeleteAll}>
                Delete All
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="p-3 text-left font-medium">ID</th>
                  <th className="p-3 text-left font-medium">Name</th>
                  <th className="p-3 text-left font-medium">Area</th>
                  <th className="p-3 text-left font-medium">Mobile</th>
                  <th className="p-3 text-left font-medium">Address</th>
                  <th className="p-3 text-left font-medium">Connection</th>
                  <th className="p-3 text-left font-medium">Cylinders</th>
                  <th className="p-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedConsumers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-muted-foreground">
                      {searchTerm ? 'No consumers found matching your search' : 'No consumers yet. Add your first consumer.'}
                    </td>
                  </tr>
                ) : (
                  paginatedConsumers.map((consumer) => (
                    <tr key={consumer.id} className="border-t hover:bg-muted/25">
                      <td className="p-3 font-mono text-xs">{consumer.consumerCode}</td>
                      <td className="p-3 font-medium">{consumer.name}</td>
                      <td className="p-3 text-xs">
                        {consumer.areaId ? areas.find((a) => a.id === consumer.areaId)?.name || '-' : '-'}
                      </td>
                      <td className="p-3 text-xs">{consumer.mobileNo || '-'}</td>
                      <td className="p-3 text-xs max-w-xs truncate">
                        {consumer.addressLine1 || '-'}
                      </td>
                      <td className="p-3 text-xs">{consumer.typeOfConnection || '-'}</td>
                      <td className="p-3 text-xs">{consumer.cylinderQuantity || 0}</td>
                      <td className="p-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEditModal(consumer)}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => handleDelete(consumer)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredConsumers.length)} of {filteredConsumers.length}
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                >
                  Previous
                </Button>
                <span className="px-3 py-1.5 text-sm">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <CardTitle>
                  {editingConsumer ? `Edit Consumer: ${editingConsumer.name}` : 'Add New Consumer'}
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Tabs */}
              <div className="flex gap-2 mt-4 border-b -mb-4">
                {[
                  { id: 'basic', label: 'Basic Info' },
                  { id: 'address', label: 'Address' },
                  { id: 'contact', label: 'Contact' },
                  { id: 'cylinder', label: 'Cylinder & Package' },
                  { id: 'connection', label: 'Connection' },
                  { id: 'financial', label: 'Financial' },
                  { id: 'other', label: 'Other' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === tab.id
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </CardHeader>

            <CardContent className="flex-1 overflow-y-auto p-6">
              {/* Basic Info Tab */}
              {activeTab === 'basic' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium">Consumer Name *</label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Enter consumer name"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Area</label>
                    <select
                      className="w-full h-10 px-3 border border-input rounded-md bg-background"
                      value={formData.areaId}
                      onChange={(e) => setFormData({ ...formData, areaId: e.target.value })}
                    >
                      <option value="">-- Select Area --</option>
                      {areas.map((area) => (
                        <option key={area.id} value={area.id}>
                          {area.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Agent</label>
                    <select
                      className="w-full h-10 px-3 border border-input rounded-md bg-background"
                      value={formData.agentId}
                      onChange={(e) => setFormData({ ...formData, agentId: e.target.value })}
                    >
                      <option value="">-- Select Agent --</option>
                      {agents.map((agent) => (
                        <option key={agent.id} value={agent.id}>
                          {agent.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Consumer Group</label>
                    <Input
                      value={formData.consumerGroup}
                      onChange={(e) => setFormData({ ...formData, consumerGroup: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Consumer Type</label>
                    <Input
                      value={formData.consType}
                      onChange={(e) => setFormData({ ...formData, consType: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {/* Address Tab */}
              {activeTab === 'address' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium">Address Line 1</label>
                    <Input
                      value={formData.addressLine1}
                      onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium">Address Line 2</label>
                    <Input
                      value={formData.addressLine2}
                      onChange={(e) => setFormData({ ...formData, addressLine2: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium">Address Line 3</label>
                    <Input
                      value={formData.addressLine3}
                      onChange={(e) => setFormData({ ...formData, addressLine3: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">PIN Code</label>
                    <Input
                      value={formData.pinCode}
                      onChange={(e) => setFormData({ ...formData, pinCode: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Taluka</label>
                    <Input
                      value={formData.taluka}
                      onChange={(e) => setFormData({ ...formData, taluka: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {/* Contact Tab */}
              {activeTab === 'contact' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Mobile Number</label>
                    <Input
                      value={formData.mobileNo}
                      onChange={(e) => setFormData({ ...formData, mobileNo: e.target.value })}
                      placeholder="10-digit mobile"
                      maxLength={10}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Residence Phone</label>
                    <Input
                      value={formData.residencePhoneNo}
                      onChange={(e) => setFormData({ ...formData, residencePhoneNo: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Office Phone</label>
                    <Input
                      value={formData.officePhoneNo}
                      onChange={(e) => setFormData({ ...formData, officePhoneNo: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Email</label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {/* Cylinder & Package Tab */}
              {activeTab === 'cylinder' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Package Code</label>
                    <Input
                      value={formData.packageCode}
                      onChange={(e) => setFormData({ ...formData, packageCode: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Package Description</label>
                    <Input
                      value={formData.packageCodeDescription}
                      onChange={(e) => setFormData({ ...formData, packageCodeDescription: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Cylinder Quantity</label>
                    <Input
                      type="number"
                      value={formData.cylinderQuantity}
                      onChange={(e) => setFormData({ ...formData, cylinderQuantity: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Cylinder Deposit Amount</label>
                    <Input
                      type="number"
                      value={formData.cylinderDepositAmount}
                      onChange={(e) => setFormData({ ...formData, cylinderDepositAmount: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Regulator Code</label>
                    <Input
                      value={formData.regulatorCode}
                      onChange={(e) => setFormData({ ...formData, regulatorCode: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Regulator Description</label>
                    <Input
                      value={formData.regulatorCodeDescription}
                      onChange={(e) => setFormData({ ...formData, regulatorCodeDescription: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Regulator Quantity</label>
                    <Input
                      type="number"
                      value={formData.regulatorQuantity}
                      onChange={(e) => setFormData({ ...formData, regulatorQuantity: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Regulator Deposit Amount</label>
                    <Input
                      type="number"
                      value={formData.regulatorDepositAmount}
                      onChange={(e) => setFormData({ ...formData, regulatorDepositAmount: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Additional Cylinder Qty</label>
                    <Input
                      type="number"
                      value={formData.additionalCylinderQty}
                      onChange={(e) => setFormData({ ...formData, additionalCylinderQty: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {/* Connection Tab */}
              {activeTab === 'connection' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Type of Connection</label>
                    <Input
                      value={formData.typeOfConnection}
                      onChange={(e) => setFormData({ ...formData, typeOfConnection: e.target.value })}
                      placeholder="e.g., 1 - New Connection"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Nature of Connection</label>
                    <Input
                      value={formData.natureOfConnection}
                      onChange={(e) => setFormData({ ...formData, natureOfConnection: e.target.value })}
                      placeholder="e.g., 1 - Domestic"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Avg Monthly Consumption</label>
                    <Input
                      type="number"
                      value={formData.avgMonthlyConsumption}
                      onChange={(e) => setFormData({ ...formData, avgMonthlyConsumption: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">EKYC Flag</label>
                    <select
                      className="w-full h-10 px-3 border border-input rounded-md bg-background"
                      value={formData.ekycFlag}
                      onChange={(e) => setFormData({ ...formData, ekycFlag: e.target.value })}
                    >
                      <option value="">-- Select --</option>
                      <option value="Y">Yes</option>
                      <option value="N">No</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">EKYC Date</label>
                    <Input
                      type="date"
                      value={formData.ekycDate}
                      onChange={(e) => setFormData({ ...formData, ekycDate: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {/* Financial Tab */}
              {activeTab === 'financial' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">Total Deposit Amount</label>
                    <Input
                      type="number"
                      value={formData.depositAmount}
                      onChange={(e) => setFormData({ ...formData, depositAmount: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Discount Percentage</label>
                    <Input
                      type="number"
                      value={formData.discountPercentage}
                      onChange={(e) => setFormData({ ...formData, discountPercentage: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Discount Amount</label>
                    <Input
                      type="number"
                      value={formData.discountAmount}
                      onChange={(e) => setFormData({ ...formData, discountAmount: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">GST Number</label>
                    <Input
                      value={formData.gstNumber}
                      onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">VAT TIN</label>
                    <Input
                      value={formData.vattin}
                      onChange={(e) => setFormData({ ...formData, vattin: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">CST No</label>
                    <Input
                      value={formData.cstNo}
                      onChange={(e) => setFormData({ ...formData, cstNo: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Licence No</label>
                    <Input
                      value={formData.licenceNo}
                      onChange={(e) => setFormData({ ...formData, licenceNo: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {/* Other Tab - Reserved for future fields */}
              {activeTab === 'other' && (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Additional fields can be added here in the future.</p>
                </div>
              )}
            </CardContent>

            <div className="border-t p-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit}>
                {editingConsumer ? 'Update Consumer' : 'Create Consumer'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
