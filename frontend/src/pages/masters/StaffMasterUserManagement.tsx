import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

interface UserGroup {
  id: string
  name: string
  userMode: number
}

interface StaffMember {
  id: number
  staffName: string
  staffCode?: string
  designation?: string
  department?: string
  email?: string
  phone?: string
  joiningDate?: string
  salary?: number
  isActive: boolean
  userId?: string
  hasUserAccount: boolean
  role?: string
  groupId?: string
  userActive?: boolean
}

export default function StaffMasterUserManagement() {
  const { selectedCompany } = useCompany()
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [userGroups, setUserGroups] = useState<UserGroup[]>([])
  const [showForm, setShowForm] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Form fields
  const [formData, setFormData] = useState({
    staffName: '',
    staffCode: '',
    email: '',
    password: '',
    phone: '',
    groupId: '',
    designation: '',
    department: '',
    salary: '',
    joiningDate: '',
    emergencyContact: '',
    notes: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pinCode: ''
  })

  const [editingRoleId, setEditingRoleId] = useState<number | null>(null)
  const [newRole, setNewRole] = useState('')

  const loadStaff = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/staff/with-users/list`)
    if (res.ok) {
      const json = await res.json()
      setStaff(json.data || [])
    }
  }

  const loadUserGroups = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/staff/user-groups/available`)
    if (res.ok) {
      const json = await res.json()
      setUserGroups(json.data || [])
    }
  }

  useEffect(() => {
    loadStaff()
    loadUserGroups()
  }, [selectedCompany])

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async () => {
    if (!selectedCompany) return
    if (!formData.staffName || !formData.email || !formData.password || !formData.phone || !formData.groupId) {
      return alert('Please fill all required fields: Name, Email, Password, Phone, and Role')
    }

    const res = await api.post(`/companies/${selectedCompany.id}/staff/with-user`, {
      staffName: formData.staffName,
      staffCode: formData.staffCode || undefined,
      email: formData.email,
      password: formData.password,
      phone: formData.phone,
      groupId: formData.groupId,
      designation: formData.designation || undefined,
      department: formData.department || undefined,
      salary: formData.salary ? parseFloat(formData.salary) : undefined,
      joiningDate: formData.joiningDate || undefined,
      emergencyContact: formData.emergencyContact || undefined,
      notes: formData.notes || undefined,
      addressLine1: formData.addressLine1 || undefined,
      addressLine2: formData.addressLine2 || undefined,
      city: formData.city || undefined,
      state: formData.state || undefined,
      pinCode: formData.pinCode || undefined
    })

    if (res.ok) {
      alert('Staff member and user account created successfully!')
      setFormData({
        staffName: '',
        staffCode: '',
        email: '',
        password: '',
        phone: '',
        groupId: '',
        designation: '',
        department: '',
        salary: '',
        joiningDate: '',
        emergencyContact: '',
        notes: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: '',
        pinCode: ''
      })
      setShowForm(false)
      await loadStaff()
    } else {
      const json = await res.json()
      alert(`Failed to create staff: ${json.error || 'Unknown error'}`)
    }
  }

  const handleUpdateRole = async (staffId: number, groupId: string) => {
    if (!selectedCompany) return

    const res = await api.put(`/companies/${selectedCompany.id}/staff/${staffId}/role`, {
      groupId
    })

    if (res.ok) {
      setEditingRoleId(null)
      await loadStaff()
    } else {
      const json = await res.json()
      alert(`Failed to update role: ${json.error || 'Unknown error'}`)
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Staff Master - User Management</h2>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : 'Add Employee'}
        </Button>
      </div>

      {showForm && (
        <Card className="mb-4">
          <CardContent className="p-4">
            <h3 className="text-lg font-semibold mb-4">Create New Employee with User Account</h3>

            {/* Login Credentials Section */}
            <div className="bg-blue-50 p-4 rounded-md mb-4">
              <h4 className="font-medium mb-3 text-blue-900">Login Credentials</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Email *</label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="employee@company.com"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Password *</label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      placeholder="Minimum 6 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2 top-2 text-gray-500"
                    >
                      {showPassword ? '👁️' : '🔒'}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium">Phone Number *</label>
                  <Input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    placeholder="10-digit phone number"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Role *</label>
                  <select
                    className="w-full border rounded-md p-2 text-sm"
                    value={formData.groupId}
                    onChange={(e) => handleInputChange('groupId', e.target.value)}
                  >
                    <option value="">Select role</option>
                    {userGroups.map(group => (
                      <option key={group.id} value={group.id}>{group.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Employee Details Section */}
            <div className="bg-gray-50 p-4 rounded-md mb-4">
              <h4 className="font-medium mb-3">Employee Details</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Full Name *</label>
                  <Input
                    value={formData.staffName}
                    onChange={(e) => handleInputChange('staffName', e.target.value)}
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Staff Code</label>
                  <Input
                    value={formData.staffCode}
                    onChange={(e) => handleInputChange('staffCode', e.target.value)}
                    placeholder="Auto-generated if empty"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Designation</label>
                  <Input
                    value={formData.designation}
                    onChange={(e) => handleInputChange('designation', e.target.value)}
                    placeholder="e.g., Manager, Cashier"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Department</label>
                  <Input
                    value={formData.department}
                    onChange={(e) => handleInputChange('department', e.target.value)}
                    placeholder="e.g., Sales, Operations"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Joining Date</label>
                  <Input
                    type="date"
                    value={formData.joiningDate}
                    onChange={(e) => handleInputChange('joiningDate', e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Salary</label>
                  <Input
                    type="number"
                    value={formData.salary}
                    onChange={(e) => handleInputChange('salary', e.target.value)}
                    placeholder="Monthly salary"
                  />
                </div>
              </div>
            </div>

            {/* Address Section */}
            <div className="bg-gray-50 p-4 rounded-md mb-4">
              <h4 className="font-medium mb-3">Address (Optional)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Address Line 1</label>
                  <Input
                    value={formData.addressLine1}
                    onChange={(e) => handleInputChange('addressLine1', e.target.value)}
                    placeholder="Street address"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Address Line 2</label>
                  <Input
                    value={formData.addressLine2}
                    onChange={(e) => handleInputChange('addressLine2', e.target.value)}
                    placeholder="Apartment, suite, etc."
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">City</label>
                  <Input
                    value={formData.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    placeholder="City"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">State</label>
                  <Input
                    value={formData.state}
                    onChange={(e) => handleInputChange('state', e.target.value)}
                    placeholder="State"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Pin Code</label>
                  <Input
                    value={formData.pinCode}
                    onChange={(e) => handleInputChange('pinCode', e.target.value)}
                    placeholder="Pin code"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Emergency Contact</label>
                  <Input
                    value={formData.emergencyContact}
                    onChange={(e) => handleInputChange('emergencyContact', e.target.value)}
                    placeholder="Emergency contact number"
                  />
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="mb-4">
              <label className="text-sm font-medium">Notes</label>
              <textarea
                className="w-full border rounded-md p-2 text-sm"
                rows={3}
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="Additional notes about the employee..."
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={handleSubmit} className="flex-1">Create Employee & User Account</Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Staff List */}
      <Card>
        <CardContent className="p-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Staff Code</th>
                  <th className="text-left p-2">Name</th>
                  <th className="text-left p-2">Designation</th>
                  <th className="text-left p-2">Email</th>
                  <th className="text-left p-2">Phone</th>
                  <th className="text-left p-2">Role</th>
                  <th className="text-left p-2">User Account</th>
                  <th className="text-left p-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {staff.map(member => (
                  <tr key={member.id} className="border-b hover:bg-gray-50">
                    <td className="p-2">{member.staffCode || '-'}</td>
                    <td className="p-2 font-medium">{member.staffName}</td>
                    <td className="p-2">{member.designation || '-'}</td>
                    <td className="p-2 text-xs">{member.email || '-'}</td>
                    <td className="p-2">{member.phone || '-'}</td>
                    <td className="p-2">
                      {editingRoleId === member.id && member.hasUserAccount ? (
                        <div className="flex gap-1 items-center">
                          <select
                            className="border rounded-md p-1 text-sm h-8 w-36"
                            value={newRole}
                            onChange={(e) => setNewRole(e.target.value)}
                          >
                            {userGroups.map(group => (
                              <option key={group.id} value={group.id}>{group.name}</option>
                            ))}
                          </select>
                          <Button size="sm" onClick={() => handleUpdateRole(member.id, newRole)}>Save</Button>
                          <Button size="sm" variant="outline" onClick={() => setEditingRoleId(null)}>Cancel</Button>
                        </div>
                      ) : (
                        <div className="flex gap-2 items-center">
                          <span className={`px-2 py-1 rounded text-xs ${
                            member.hasUserAccount ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {member.role || 'No Role'}
                          </span>
                          {member.hasUserAccount && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 text-xs"
                              onClick={() => {
                                setEditingRoleId(member.id)
                                setNewRole(member.groupId || '')
                              }}
                            >
                              Edit
                            </Button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="p-2">
                      <span className={`px-2 py-1 rounded text-xs ${
                        member.hasUserAccount ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {member.hasUserAccount ? `✓ ${member.userId}` : '✗ No Account'}
                      </span>
                    </td>
                    <td className="p-2">
                      <span className={`px-2 py-1 rounded text-xs ${
                        member.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {member.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
                {staff.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-4 text-center text-gray-500">
                      No staff members found. Click "Add Employee" to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
