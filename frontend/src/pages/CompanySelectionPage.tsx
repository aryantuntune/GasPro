import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useCompany } from '@/contexts/CompanyContext'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Building2, Plus, Search, AlertCircle } from 'lucide-react'

export default function CompanySelectionPage() {
  const { companies, selectedCompany, selectCompany, createCompany, isLoading } = useCompany()
  const { user } = useAuth()
  const [searchTerm, setSearchTerm] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [error, setError] = useState('')
  const [newCompany, setNewCompany] = useState({
    companyName: '',
    address: '',
    address2: '',
    state: '',
    country: 'India',
    gstin: '',
    panNo: '',
    phone: '',
    email: '',
    pinCode: ''
  })

  // Check if user is admin or superadmin
  const isAdmin = user?.userRole === 'ADMIN' || user?.userRole === 'SUPERADMIN'

  const filteredCompanies = companies.filter(company =>
    company.companyName.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!isAdmin) {
      setError('Only admin or superadmin can create companies')
      return
    }

    try {
      const company = await createCompany(newCompany)
      selectCompany(company)
      setShowCreateForm(false)
      setNewCompany({
        companyName: '',
        address: '',
        address2: '',
        state: '',
        country: 'India',
        gstin: '',
        panNo: '',
        phone: '',
        email: '',
        pinCode: ''
      })
    } catch (error: any) {
      console.error('Failed to create company:', error)
      setError(error.message || 'Failed to create company')
    }
  }

  if (selectedCompany) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Select Company</h1>
        <p className="text-muted-foreground">
          Choose a company to work with or create a new one
        </p>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search companies..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        {isAdmin && (
          <Button onClick={() => setShowCreateForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Company
          </Button>
        )}
      </div>

      {showCreateForm && isAdmin && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create New Company</CardTitle>
            <CardDescription>
              Set up a new company with default accounting structure
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateCompany} className="space-y-4">
              {error && (
                <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded">
                  <AlertCircle className="h-4 w-4" />
                  <span className="text-sm">{error}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="text-sm font-medium">Company Name *</label>
                  <Input
                    value={newCompany.companyName}
                    onChange={(e) => setNewCompany({...newCompany, companyName: e.target.value})}
                    required
                    placeholder="Enter company name"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Address Line 1 *</label>
                  <Input
                    value={newCompany.address}
                    onChange={(e) => setNewCompany({...newCompany, address: e.target.value})}
                    required
                    placeholder="Street address"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Address Line 2</label>
                  <Input
                    value={newCompany.address2}
                    onChange={(e) => setNewCompany({...newCompany, address2: e.target.value})}
                    placeholder="Apt, suite, etc (optional)"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">State *</label>
                  <Input
                    value={newCompany.state}
                    onChange={(e) => setNewCompany({...newCompany, state: e.target.value})}
                    required
                    placeholder="Enter state"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">PIN Code</label>
                  <Input
                    value={newCompany.pinCode}
                    onChange={(e) => setNewCompany({...newCompany, pinCode: e.target.value})}
                    placeholder="Enter PIN code"
                    maxLength={6}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">GST Number</label>
                  <Input
                    value={newCompany.gstin}
                    onChange={(e) => setNewCompany({...newCompany, gstin: e.target.value})}
                    placeholder="Enter GSTIN"
                    maxLength={15}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">PAN Number</label>
                  <Input
                    value={newCompany.panNo}
                    onChange={(e) => setNewCompany({...newCompany, panNo: e.target.value})}
                    placeholder="Enter PAN"
                    maxLength={10}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Phone</label>
                  <Input
                    value={newCompany.phone}
                    onChange={(e) => setNewCompany({...newCompany, phone: e.target.value})}
                    placeholder="Enter phone number"
                    type="tel"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Email</label>
                  <Input
                    value={newCompany.email}
                    onChange={(e) => setNewCompany({...newCompany, email: e.target.value})}
                    placeholder="Enter email"
                    type="email"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Creating...' : 'Create Company'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCompanies.map((company) => (
          <Card key={company.id} className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-center space-x-2">
                <Building2 className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">{company.companyName}</CardTitle>
              </div>
              <CardDescription>
                {company.state}, {company.country}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                {company.gstNo && <p><strong>GST No:</strong> {company.gstNo}</p>}
                {company.phone && <p><strong>Phone:</strong> {company.phone}</p>}
                {company.email && <p><strong>Email:</strong> {company.email}</p>}
              </div>
              <Button
                className="w-full mt-4"
                onClick={() => selectCompany(company)}
              >
                Select Company
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredCompanies.length === 0 && (
        <div className="text-center py-12">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No companies found</h3>
          <p className="text-muted-foreground mb-4">
            {searchTerm ? 'Try adjusting your search terms' : 'Create your first company to get started'}
          </p>
          {!searchTerm && (
            <Button onClick={() => setShowCreateForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Company
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
