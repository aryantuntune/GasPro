import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

interface Staff {
  id: number
  staffName: string
  staffCode?: string
  designation?: string
  department?: string
  email?: string
  contactInfo?: {
    mobile?: string
    phone?: string
  }
  joiningDate?: string
  salary?: number
  isActive: boolean
}

interface ActionLog {
  logId: string
  actionType: string
  actionDescription: string
  actionModule: string
  timestamp: string
  performedBy: {
    userId: string
    userName?: string
  }
  isSuccessful: boolean
  duration?: number
}

export default function StaffMasterPageNew() {
  const { selectedCompany } = useCompany()
  const [staff, setStaff] = useState<Staff[]>([])
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null)
  const [actionLogs, setActionLogs] = useState<ActionLog[]>([])
  const [activeTab, setActiveTab] = useState('list')

  // Form states
  const [staffName, setStaffName] = useState('')
  const [staffCode, setStaffCode] = useState('')
  const [designation, setDesignation] = useState('')
  const [department, setDepartment] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [phone, setPhone] = useState('')
  const [joiningDate, setJoiningDate] = useState('')
  const [salary, setSalary] = useState('')

  // Edit states
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editStaffName, setEditStaffName] = useState('')
  const [editStaffCode, setEditStaffCode] = useState('')
  const [editDesignation, setEditDesignation] = useState('')
  const [editDepartment, setEditDepartment] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editMobile, setEditMobile] = useState('')

  const loadStaff = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/staff`)
    if (res.ok) {
      const json = await res.json()
      setStaff(json.data || [])
    }
  }

  const loadActionLogs = async (staffId: number) => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/staff/${staffId}/actions`)
    if (res.ok) {
      const json = await res.json()
      setActionLogs(json.data || [])
    }
  }

  useEffect(() => {
    loadStaff()
  }, [selectedCompany])

  const addStaff = async () => {
    if (!selectedCompany) return
    if (!staffName) return alert('Staff name is required')

    const res = await api.post(`/companies/${selectedCompany.id}/staff`, {
      staffName,
      staffCode: staffCode || undefined,
      designation: designation || undefined,
      department: department || undefined,
      email: email || undefined,
      contactInfo: {
        mobile: mobile || undefined,
        phone: phone || undefined,
        email: email || undefined
      },
      joiningDate: joiningDate || undefined,
      salary: salary ? parseFloat(salary) : undefined
    })

    if (res.ok) {
      // Clear form
      setStaffName('')
      setStaffCode('')
      setDesignation('')
      setDepartment('')
      setEmail('')
      setMobile('')
      setPhone('')
      setJoiningDate('')
      setSalary('')
      await loadStaff()
    } else {
      const json = await res.json()
      alert(`Failed to create staff: ${json.error || 'Unknown error'}`)
    }
  }

  const updateStaff = async (id: number) => {
    if (!selectedCompany) return

    const res = await api.put(`/companies/${selectedCompany.id}/staff/${id}`, {
      staffName: editStaffName,
      staffCode: editStaffCode || undefined,
      designation: editDesignation || undefined,
      department: editDepartment || undefined,
      email: editEmail || undefined,
      contactInfo: {
        mobile: editMobile || undefined,
        email: editEmail || undefined
      }
    })

    if (res.ok) {
      setEditingId(null)
      await loadStaff()
    } else {
      const json = await res.json()
      alert(`Failed to update staff: ${json.error || 'Unknown error'}`)
    }
  }

  const deleteStaff = async (id: number) => {
    if (!selectedCompany) return
    if (!confirm('Delete this staff member?')) return

    const res = await api.delete(`/companies/${selectedCompany.id}/staff/${id}`)
    if (res.ok) {
      await loadStaff()
    } else {
      const json = await res.json()
      alert(`Failed to delete staff: ${json.error || 'Unknown error'}`)
    }
  }

  const viewActionLogs = (staffMember: Staff) => {
    setSelectedStaff(staffMember)
    loadActionLogs(staffMember.id)
    setActiveTab('logs')
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getActionTypeColor = (type: string) => {
    switch (type) {
      case 'CREATE': return 'text-green-600 bg-green-50'
      case 'UPDATE': return 'text-blue-600 bg-blue-50'
      case 'DELETE': return 'text-red-600 bg-red-50'
      case 'LOGIN': return 'text-purple-600 bg-purple-50'
      case 'LOGOUT': return 'text-gray-600 bg-gray-50'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Staff Master</h2>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="list">Staff List</TabsTrigger>
          <TabsTrigger value="logs">Action Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="list">
          <Card>
            <CardContent className="p-4 space-y-4">
              {/* Add New Staff Form */}
              <div className="border-b pb-4">
                <h3 className="text-lg font-semibold mb-3">Add New Staff</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-sm font-medium">Staff Name *</label>
                    <Input value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="Full Name" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Staff Code</label>
                    <Input value={staffCode} onChange={(e) => setStaffCode(e.target.value)} placeholder="Code" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Designation</label>
                    <Input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Position" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Department</label>
                    <Input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Department" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Email</label>
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Mobile</label>
                    <Input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile Number" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Phone</label>
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone Number" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Joining Date</label>
                    <Input type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Salary</label>
                    <Input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="0.00" />
                  </div>
                  <div className="flex items-end">
                    <Button onClick={addStaff} className="w-full">Add Staff</Button>
                  </div>
                </div>
              </div>

              {/* Staff List */}
              <div>
                <h3 className="text-lg font-semibold mb-3">Staff Members ({staff.length})</h3>
                <div className="space-y-2">
                  {staff.map((s) => (
                    <div key={s.id} className="border rounded p-3">
                      {editingId === s.id ? (
                        <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
                          <Input value={editStaffName} onChange={(e) => setEditStaffName(e.target.value)} placeholder="Name" />
                          <Input value={editStaffCode} onChange={(e) => setEditStaffCode(e.target.value)} placeholder="Code" />
                          <Input value={editDesignation} onChange={(e) => setEditDesignation(e.target.value)} placeholder="Designation" />
                          <Input value={editDepartment} onChange={(e) => setEditDepartment(e.target.value)} placeholder="Department" />
                          <Input value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="Email" />
                          <Input value={editMobile} onChange={(e) => setEditMobile(e.target.value)} placeholder="Mobile" />
                          <div className="flex gap-2 md:col-span-6">
                            <Button size="sm" onClick={() => updateStaff(s.id)}>Save</Button>
                            <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <h4 className="font-semibold">{s.staffName}</h4>
                              {s.staffCode && <span className="text-sm text-gray-500">({s.staffCode})</span>}
                              {!s.isActive && <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">Inactive</span>}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">
                              {s.designation && <span>{s.designation}</span>}
                              {s.department && <span> • {s.department}</span>}
                              {s.email && <span> • {s.email}</span>}
                              {s.contactInfo?.mobile && <span> • {s.contactInfo.mobile}</span>}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => viewActionLogs(s)}
                            >
                              View Logs
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingId(s.id)
                                setEditStaffName(s.staffName)
                                setEditStaffCode(s.staffCode || '')
                                setEditDesignation(s.designation || '')
                                setEditDepartment(s.department || '')
                                setEditEmail(s.email || '')
                                setEditMobile(s.contactInfo?.mobile || '')
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600"
                              onClick={() => deleteStaff(s.id)}
                            >
                              Delete
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          <Card>
            <CardContent className="p-4">
              <div className="mb-4">
                <h3 className="text-lg font-semibold">
                  Action Logs {selectedStaff && `for ${selectedStaff.staffName}`}
                </h3>
                {selectedStaff && (
                  <p className="text-sm text-gray-600 mt-1">
                    {selectedStaff.designation} {selectedStaff.department && `• ${selectedStaff.department}`}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                {actionLogs.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No action logs found</p>
                ) : (
                  actionLogs.map((log) => (
                    <div key={log.logId} className="border rounded p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs px-2 py-1 rounded font-medium ${getActionTypeColor(log.actionType)}`}>
                              {log.actionType}
                            </span>
                            <span className="text-sm text-gray-600">{formatDate(log.timestamp)}</span>
                            {log.duration && (
                              <span className="text-xs text-gray-400">({log.duration}ms)</span>
                            )}
                          </div>
                          <p className="text-sm font-medium">{log.actionDescription}</p>
                          {log.actionModule && (
                            <p className="text-xs text-gray-500 mt-1">Module: {log.actionModule}</p>
                          )}
                          {log.performedBy.userName && (
                            <p className="text-xs text-gray-500">By: {log.performedBy.userName} ({log.performedBy.userId})</p>
                          )}
                        </div>
                        {!log.isSuccessful && (
                          <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">Failed</span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
