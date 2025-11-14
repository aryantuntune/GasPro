import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

export default function DeliveryManMasterPage() {
  const { selectedCompany } = useCompany()
  const [items, setItems] = useState<any[]>([])

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [employeeCode, setEmployeeCode] = useState('')

  const [editingId, setEditingId] = useState('')
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editEmployeeCode, setEditEmployeeCode] = useState('')

  const load = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/delivery-men`)
    if (res.ok) {
      const json = await res.json()
      setItems(json.data || [])
    }
  }

  useEffect(() => { load() }, [selectedCompany])

  const add = async () => {
    if (!selectedCompany) return
    if (!name) return alert('Name is required')
    const res = await api.post(`/companies/${selectedCompany.id}/delivery-men`, {
      name,
      employeeCode: employeeCode || undefined,
      contactInfo: { phone: phone || undefined }
    })
    if (res.ok) {
      setName(''); setPhone(''); setEmployeeCode('')
      await load()
    } else {
      alert('Failed to create delivery man')
    }
  }

  const save = async (id: string) => {
    if (!selectedCompany) return
    const res = await api.put(`/companies/${selectedCompany.id}/delivery-men/${id}`, {
      name: editName,
      employeeCode: editEmployeeCode || undefined,
      contactInfo: { phone: editPhone || undefined }
    })
    if (res.ok) {
      setEditingId('')
      await load()
    } else {
      alert('Failed to update delivery man')
    }
  }

  const remove = async (id: string) => {
    if (!selectedCompany) return
    if (!confirm('Delete this delivery man?')) return
    const res = await api.delete(`/companies/${selectedCompany.id}/delivery-men/${id}`)
    if (res.ok) await load()
    else alert('Failed to delete delivery man')
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Delivery Man Master</h2>
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Name *</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
            </div>
            <div>
              <label className="text-sm font-medium">Phone</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" />
            </div>
            <div>
              <label className="text-sm font-medium">Employee Code</label>
              <Input value={employeeCode} onChange={(e) => setEmployeeCode(e.target.value)} placeholder="Code" />
            </div>
            <Button onClick={add}>Add</Button>
          </div>
          <ul className="space-y-2 text-sm">
            {items.map((d: any) => (
              <li key={d.id} className="flex items-center gap-2">
                {editingId === d.id ? (
                  <>
                    <Input className="h-8 w-48" value={editName} onChange={(e) => setEditName(e.target.value)} />
                    <Input className="h-8 w-32" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="Phone" />
                    <Input className="h-8 w-32" value={editEmployeeCode} onChange={(e) => setEditEmployeeCode(e.target.value)} placeholder="Code" />
                    <Button size="sm" onClick={() => save(d.id)}>Save</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId('')}>Cancel</Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1">{d.name}</span>
                    <span className="text-muted-foreground">{d.contactInfo?.phone || d.contactInfo?.mobile || ''}</span>
                    <Button size="sm" variant="outline" onClick={() => { setEditingId(d.id); setEditName(d.name || ''); setEditPhone(d.contactInfo?.phone || ''); setEditEmployeeCode(d.employeeCode || '') }}>Edit</Button>
                    <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(d.id)}>Delete</Button>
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
