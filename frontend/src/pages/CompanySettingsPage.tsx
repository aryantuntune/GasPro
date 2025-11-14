import { useState, useEffect } from 'react'
import { useCompany } from '@/contexts/CompanyContext'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DarkModeToggle } from '@/components/ui/DarkModeToggle'
import { useDarkMode } from '@/contexts/DarkModeContext'
import api from '@/lib/api'
import { 
  Building2, 
  Users, 
  Settings, 
  Save,
  Edit,
  Trash2,
  UserPlus,
  Mail,
  Shield,
  User,
  X,
  Palette,
  Sun,
  Moon
} from 'lucide-react'

interface Member {
  id: string
  name: string
  email: string
  role: 'Owner' | 'Admin' | 'User' | 'Viewer'
  status: 'Active' | 'Pending' | 'Inactive'
  joinedAt: string
}

export default function CompanySettingsPage() {
  const { selectedCompany, updateCompany } = useCompany()
  const { user } = useAuth()
  const { isDarkMode } = useDarkMode()
  const [isEditing, setIsEditing] = useState(false)
  const [showAddMember, setShowAddMember] = useState(false)
  const [editingMember, setEditingMember] = useState<Member | null>(null)
  const [newMember, setNewMember] = useState({
    name: '',
    email: '',
    role: 'User' as 'Owner' | 'Admin' | 'User' | 'Viewer'
  })
  
  const [companyData, setCompanyData] = useState({
    companyName: selectedCompany?.companyName || '',
    address: selectedCompany?.address || '',
    state: selectedCompany?.state || '',
    country: selectedCompany?.country || '',
    gstin: selectedCompany?.gstin || '',
    financialYearStart: selectedCompany?.financialYearStart || '',
    booksBeginningFrom: selectedCompany?.booksBeginningFrom || '',
    baseCurrencyId: selectedCompany?.baseCurrencyId || '',
    stockValuationMethod: selectedCompany?.stockValuationMethod || 'FIFO'
  })

  // Mock members data - in real app, this would come from API
  const [members, setMembers] = useState<Member[]>([
    {
      id: '1',
      name: user?.displayName || 'You',
      email: user?.email || '',
      role: 'Owner',
      status: 'Active',
      joinedAt: new Date().toISOString().split('T')[0]
    }
  ])

  const handleSave = async () => {
    if (!selectedCompany) return
    
    try {
      await updateCompany(selectedCompany.id, companyData)
      setIsEditing(false)
    } catch (error) {
      console.error('Failed to update company:', error)
    }
  }

  const handleCancel = () => {
    setCompanyData({
      companyName: selectedCompany?.companyName || '',
      address: selectedCompany?.address || '',
      state: selectedCompany?.state || '',
      country: selectedCompany?.country || '',
      gstin: selectedCompany?.gstin || '',
      financialYearStart: selectedCompany?.financialYearStart || '',
      booksBeginningFrom: selectedCompany?.booksBeginningFrom || '',
      baseCurrencyId: selectedCompany?.baseCurrencyId || '',
      stockValuationMethod: selectedCompany?.stockValuationMethod || 'FIFO'
    })
    setIsEditing(false)
  }

  const handleAddMember = async () => {
    if (!newMember.name || !newMember.email) {
      alert('Please fill in name and email')
      return
    }

    if (!selectedCompany) {
      alert('No company selected')
      return
    }

    try {
      const response = await api.post(`/companies/${selectedCompany.id}/members`, {
        email: newMember.email,
        name: newMember.name,
        role: newMember.role
      })

      if (!response.ok) {
        throw new Error('Failed to add member')
      }

      const result = await response.json()
      console.log('Member added successfully:', result.data)
      
      // Reset form
      setNewMember({ name: '', email: '', role: 'User' })
      setShowAddMember(false)
      
      // Reload members
      loadMembers()
      
      alert('Member invited successfully!')
    } catch (error) {
      console.error('Failed to add member:', error)
      alert('Failed to add member. Please try again.')
    }
  }

  const handleEditMember = (member: Member) => {
    setEditingMember(member)
  }

  const loadMembers = async () => {
    if (!selectedCompany) return

    try {
      const response = await api.get(`/companies/${selectedCompany.id}/members`)

      if (response.ok) {
        const result = await response.json()
        setMembers(result.data || [])
      }
    } catch (error) {
      console.error('Failed to load members:', error)
    }
  }

  const handleUpdateMember = async (memberId: string, updates: Partial<Member>) => {
    if (!selectedCompany) return

    try {
      const response = await api.put(`/companies/${selectedCompany.id}/members/${memberId}`, updates)

      if (response.ok) {
        await loadMembers()
        setEditingMember(null)
        alert('Member updated successfully!')
      } else {
        alert('Failed to update member')
      }
    } catch (error) {
      console.error('Failed to update member:', error)
      alert('Failed to update member')
    }
  }

  const handleDeleteMember = async (memberId: string) => {
    if (!selectedCompany) return
    if (!confirm('Are you sure you want to remove this member?')) return

    try {
      const response = await api.delete(`/companies/${selectedCompany.id}/members/${memberId}`)

      if (response.ok) {
        await loadMembers()
        alert('Member removed successfully!')
      } else {
        alert('Failed to remove member')
      }
    } catch (error) {
      console.error('Failed to remove member:', error)
      alert('Failed to remove member')
    }
  }

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'Owner': return 'bg-purple-100 text-purple-800'
      case 'Admin': return 'bg-blue-100 text-blue-800'
      case 'User': return 'bg-green-100 text-green-800'
      case 'Viewer': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'bg-green-100 text-green-800'
      case 'Pending': return 'bg-yellow-100 text-yellow-800'
      case 'Inactive': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  useEffect(() => {
    loadMembers()
  }, [selectedCompany])

  if (!selectedCompany) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">No Company Selected</h2>
        <p className="text-muted-foreground">Please select a company to manage settings</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Company Settings</h1>
        <p className="text-muted-foreground">
          Manage your company information and settings
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center space-x-2">
                    <Building2 className="h-5 w-5" />
                    <span>Company Information</span>
                  </CardTitle>
                  <CardDescription>
                    Basic company details and contact information
                  </CardDescription>
                </div>
                <div className="flex space-x-2">
                  {isEditing ? (
                    <>
                      <Button variant="outline" onClick={handleCancel}>
                        Cancel
                      </Button>
                      <Button onClick={handleSave}>
                        <Save className="h-4 w-4 mr-2" />
                        Save Changes
                      </Button>
                    </>
                  ) : (
                    <Button onClick={() => setIsEditing(true)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Company Name</label>
                  <Input
                    value={companyData.companyName}
                    onChange={(e) => setCompanyData({...companyData, companyName: e.target.value})}
                    disabled={!isEditing}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">State</label>
                  <Input
                    value={companyData.state}
                    onChange={(e) => setCompanyData({...companyData, state: e.target.value})}
                    disabled={!isEditing}
                  />
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium">Address</label>
                <Input
                  value={companyData.address}
                  onChange={(e) => setCompanyData({...companyData, address: e.target.value})}
                  disabled={!isEditing}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Country</label>
                  <Input
                    value={companyData.country}
                    onChange={(e) => setCompanyData({...companyData, country: e.target.value})}
                    disabled={!isEditing}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">GSTIN (Optional)</label>
                  <Input
                    value={companyData.gstin}
                    onChange={(e) => setCompanyData({...companyData, gstin: e.target.value})}
                    disabled={!isEditing}
                    placeholder="22AAAAA0000A1Z5"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Members Management */}
        <TabsContent value="members">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center space-x-2">
                    <Users className="h-5 w-5" />
                    <span>Team Members</span>
                  </CardTitle>
                  <CardDescription>
                    Manage users and their permissions
                  </CardDescription>
                </div>
                <Button onClick={() => setShowAddMember(true)}>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Member
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Add Member Form */}
              {showAddMember && (
                <div className="mb-6 p-4 border rounded-lg bg-muted/50">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium">Add New Member</h3>
                    <Button variant="outline" size="sm" onClick={() => setShowAddMember(false)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium">Name</label>
                      <Input
                        placeholder="Enter member name"
                        value={newMember.name}
                        onChange={(e) => setNewMember({...newMember, name: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Email</label>
                      <Input
                        type="email"
                        placeholder="Enter email address"
                        value={newMember.email}
                        onChange={(e) => setNewMember({...newMember, email: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Role</label>
                      <select
                        className="w-full px-3 py-2 border border-input bg-background rounded-md"
                        value={newMember.role}
                        onChange={(e) => setNewMember({...newMember, role: e.target.value as any})}
                      >
                        <option value="Viewer">Viewer</option>
                        <option value="User">User</option>
                        <option value="Admin">Admin</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end space-x-2 mt-4">
                    <Button variant="outline" onClick={() => setShowAddMember(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddMember}>
                      Add Member
                    </Button>
                  </div>
                </div>
              )}

              {/* Members List */}
              <div className="space-y-4">
                {members.map((member) => (
                  <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="p-2 bg-muted rounded-full">
                        <User className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium">{member.name}</h3>
                          <span className={`px-2 py-1 text-xs rounded-full ${getRoleColor(member.role)}`}>
                            {member.role}
                          </span>
                          <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(member.status)}`}>
                            {member.status}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                          <Mail className="h-3 w-3" />
                          <span>{member.email}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Joined: {member.joinedAt}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {editingMember?.id === member.id ? (
                        <div className="flex items-center space-x-2">
                          <select
                            className="px-2 py-1 text-sm border border-input bg-background rounded"
                            value={editingMember.role}
                            onChange={(e) => setEditingMember({...editingMember, role: e.target.value as any})}
                          >
                            <option value="Viewer">Viewer</option>
                            <option value="User">User</option>
                            <option value="Admin">Admin</option>
                          </select>
                          <Button 
                            size="sm" 
                            onClick={() => handleUpdateMember(member.id, { role: editingMember.role })}
                          >
                            Save
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => setEditingMember(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleEditMember(member)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {member.role !== 'Owner' && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleDeleteMember(member.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Role Permissions Info */}
              <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                <h4 className="font-medium mb-3">Role Permissions</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <div className="flex items-center space-x-2 mb-2">
                      <Shield className="h-4 w-4 text-purple-600" />
                      <span className="font-medium">Owner</span>
                    </div>
                    <p className="text-muted-foreground">Full access to all features and settings</p>
                  </div>
                  <div>
                    <div className="flex items-center space-x-2 mb-2">
                      <Shield className="h-4 w-4 text-blue-600" />
                      <span className="font-medium">Admin</span>
                    </div>
                    <p className="text-muted-foreground">Manage users, settings, and all transactions</p>
                  </div>
                  <div>
                    <div className="flex items-center space-x-2 mb-2">
                      <Shield className="h-4 w-4 text-green-600" />
                      <span className="font-medium">User</span>
                    </div>
                    <p className="text-muted-foreground">Create and edit transactions, view reports</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Financial Settings */}
        <TabsContent value="financial">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center space-x-2">
                    <Settings className="h-5 w-5" />
                    <span>Financial Settings</span>
                  </CardTitle>
                  <CardDescription>
                    Configure financial year and accounting settings
                  </CardDescription>
                </div>
                <div className="flex space-x-2">
                  {isEditing ? (
                    <>
                      <Button variant="outline" onClick={handleCancel}>
                        Cancel
                      </Button>
                      <Button onClick={handleSave}>
                        <Save className="h-4 w-4 mr-2" />
                        Save Changes
                      </Button>
                    </>
                  ) : (
                    <Button onClick={() => setIsEditing(true)}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Financial Year Start</label>
                  <Input
                    type="date"
                    value={companyData.financialYearStart}
                    onChange={(e) => setCompanyData({...companyData, financialYearStart: e.target.value})}
                    disabled={!isEditing}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Books Beginning From</label>
                  <Input
                    type="date"
                    value={companyData.booksBeginningFrom}
                    onChange={(e) => setCompanyData({...companyData, booksBeginningFrom: e.target.value})}
                    disabled={!isEditing}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Base Currency</label>
                  <Input
                    value={companyData.baseCurrencyId}
                    onChange={(e) => setCompanyData({...companyData, baseCurrencyId: e.target.value})}
                    disabled={!isEditing}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Stock Valuation Method</label>
                  <select
                    value={companyData.stockValuationMethod}
                    onChange={(e) => setCompanyData({...companyData, stockValuationMethod: e.target.value as 'FIFO' | 'WeightedAverage'})}
                    disabled={!isEditing}
                    className="w-full px-3 py-2 border border-input bg-background rounded-md"
                  >
                    <option value="FIFO">FIFO</option>
                    <option value="WeightedAverage">Weighted Average</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Appearance Settings */}
        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center space-x-2">
                    <Palette className="h-5 w-5" />
                    <span>Appearance</span>
                  </CardTitle>
                  <CardDescription>
                    Customize the look and feel of your application
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="p-2 bg-muted rounded-full">
                    {isDarkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                  </div>
                  <div>
                    <h3 className="font-medium">Dark Mode</h3>
                    <p className="text-sm text-muted-foreground">
                      Switch between light and dark themes
                    </p>
                  </div>
                </div>
                <DarkModeToggle />
              </div>

              <div className="p-4 bg-muted/50 rounded-lg">
                <h4 className="font-medium mb-3">Theme Preview</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-3 bg-card border border-border rounded">
                    <p className="font-medium text-card-foreground">Card Background</p>
                    <p className="text-muted-foreground">Used for cards and containers</p>
                  </div>
                  <div className="p-3 bg-background border border-border rounded">
                    <p className="font-medium text-foreground">Page Background</p>
                    <p className="text-muted-foreground">Main page background color</p>
                  </div>
                  <div className="p-3 bg-primary text-primary-foreground rounded">
                    <p className="font-medium">Primary Color</p>
                    <p>Buttons and important elements</p>
                  </div>
                  <div className="p-3 bg-muted rounded">
                    <p className="font-medium text-foreground">Muted Background</p>
                    <p className="text-muted-foreground">Subtle backgrounds and hover states</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
