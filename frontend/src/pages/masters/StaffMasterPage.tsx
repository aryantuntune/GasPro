import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

export default function StaffMasterPage() {
  const { selectedCompany } = useCompany()
  const [items, setItems] = useState<any[]>([])

  const [employeeName, setEmployeeName] = useState('')
  const [employeeCode, setEmployeeCode] = useState('')
  const [designation, setDesignation] = useState('')
  const [department, setDepartment] = useState('')

  const [editingId, setEditingId] = useState('')
  const [editEmployeeName, setEditEmployeeName] = useState('')
  const [editEmployeeCode, setEditEmployeeCode] = useState('')
  const [editDesignation, setEditDesignation] = useState('')
  const [editDepartment, setEditDepartment] = useState('')

  const load = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/staff`)
    if (res.ok) {
      const json = await res.json()
      setItems(json.data || [])
    }
  }

  useEffect(() => { load() }, [selectedCompany])

  const add = async () => {
    if (!selectedCompany) return
    if (!employeeName) return alert('Name is required')
    const res = await api.post(`/companies/${selectedCompany.id}/staff`, {
      staffName: employeeName,
      staffCode: employeeCode || undefined,
      designation: designation || undefined,
      department: department || undefined
    })
    if (res.ok) {
      setEmployeeName(''); setEmployeeCode(''); setDesignation(''); setDepartment('')
      await load()
    } else {
      const json = await res.json()
      alert(`Failed to create staff: ${json.error || 'Unknown error'}`)
    }
  }

  const save = async (id: string) => {
    if (!selectedCompany) return
    const res = await api.put(`/companies/${selectedCompany.id}/staff/${id}`, {
      staffName: editEmployeeName,
      staffCode: editEmployeeCode || undefined,
      designation: editDesignation || undefined,
      department: editDepartment || undefined
    })
    if (res.ok) {
      setEditingId('')
      await load()
    } else {
      const json = await res.json()
      alert(`Failed to update staff: ${json.error || 'Unknown error'}`)
    }
  }

  const remove = async (id: string) => {
    if (!selectedCompany) return
    if (!confirm('Delete this staff member?')) return
    const res = await api.delete(`/companies/${selectedCompany.id}/staff/${id}`)
    if (res.ok) await load()
    else {
      const json = await res.json()
      alert(`Failed to delete staff: ${json.error || 'Unknown error'}`)
    }
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Staff Master</h2>
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-2 items-end">
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Employee Name *</label>
              <Input value={employeeName} onChange={(e) => setEmployeeName(e.target.value)} placeholder="Name" />
            </div>
            <div>
              <label className="text-sm font-medium">Code</label>
              <Input value={employeeCode} onChange={(e) => setEmployeeCode(e.target.value)} placeholder="Code" />
            </div>
            <div>
              <label className="text-sm font-medium">Designation</label>
              <Input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Designation" />
            </div>
            <div>
              <label className="text-sm font-medium">Department</label>
              <Input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Department" />
            </div>
            <Button onClick={add}>Add Employee</Button>
          </div>
          <ul className="space-y-2 text-sm">
            {items.map((e: any) => (
              <li key={e.id} className="flex items-center gap-2">
                {editingId === e.id ? (
                  <>
                    <Input className="h-8 w-48" value={editEmployeeName} onChange={(e) => setEditEmployeeName(e.target.value)} />
                    <Input className="h-8 w-24" value={editEmployeeCode} onChange={(e) => setEditEmployeeCode(e.target.value)} placeholder="Code" />
                    <Input className="h-8 w-36" value={editDesignation} onChange={(e) => setEditDesignation(e.target.value)} placeholder="Designation" />
                    <Input className="h-8 w-36" value={editDepartment} onChange={(e) => setEditDepartment(e.target.value)} placeholder="Department" />
                    <Button size="sm" onClick={() => save(e.id)}>Save</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId('')}>Cancel</Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1">{e.staffName}</span>
                    <span className="text-muted-foreground">{e.designation || ''}</span>
                    <Button size="sm" variant="outline" onClick={() => { setEditingId(e.id); setEditEmployeeName(e.staffName || ''); setEditEmployeeCode(e.staffCode || ''); setEditDesignation(e.designation || ''); setEditDepartment(e.department || '') }}>Edit</Button>
                    <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(e.id)}>Delete</Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
