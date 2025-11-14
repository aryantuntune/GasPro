import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

export default function MechanicMasterPage() {
  const { selectedCompany } = useCompany()
  const [items, setItems] = useState<any[]>([])

  const [name, setName] = useState('')
  const [specialization, setSpecialization] = useState('')
  const [chargeRate, setChargeRate] = useState<number | ''>('')

  const [editingId, setEditingId] = useState('')
  const [editName, setEditName] = useState('')
  const [editSpecialization, setEditSpecialization] = useState('')
  const [editChargeRate, setEditChargeRate] = useState<number | ''>('')

  const load = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/mechanics`)
    if (res.ok) {
      const json = await res.json()
      setItems(json.data || [])
    }
  }

  useEffect(() => { load() }, [selectedCompany])

  const add = async () => {
    if (!selectedCompany) return
    if (!name) return alert('Name is required')
    const payload: any = {
      name,
      specialization: specialization || undefined,
      chargeRate: typeof chargeRate === 'number' ? chargeRate : undefined
    }
    const res = await api.post(`/companies/${selectedCompany.id}/mechanics`, payload)
    if (res.ok) {
      setName(''); setSpecialization(''); setChargeRate('')
      await load()
    } else {
      alert('Failed to create mechanic')
    }
  }

  const save = async (id: string) => {
    if (!selectedCompany) return
    const payload: any = {
      name: editName,
      specialization: editSpecialization || undefined,
      chargeRate: typeof editChargeRate === 'number' ? editChargeRate : undefined
    }
    const res = await api.put(`/companies/${selectedCompany.id}/mechanics/${id}`, payload)
    if (res.ok) {
      setEditingId('')
      await load()
    } else {
      alert('Failed to update mechanic')
    }
  }

  const remove = async (id: string) => {
    if (!selectedCompany) return
    if (!confirm('Delete this mechanic?')) return
    const res = await api.delete(`/companies/${selectedCompany.id}/mechanics/${id}`)
    if (res.ok) await load()
    else alert('Failed to delete mechanic')
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Mechanics Master</h2>
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Name *</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
            </div>
            <div>
              <label className="text-sm font-medium">Specialization</label>
              <Input value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="Electrical/Mechanical/..." />
            </div>
            <div>
              <label className="text-sm font-medium">Charge Rate</label>
              <Input type="number" value={chargeRate} onChange={(e) => setChargeRate(e.target.value === '' ? '' : Number(e.target.value))} placeholder="0" />
            </div>
            <Button onClick={add}>Add Mechanic</Button>
          </div>
          <ul className="space-y-2 text-sm">
            {items.map((m: any) => (
              <li key={m.id} className="flex items-center gap-2">
                {editingId === m.id ? (
                  <>
                    <Input className="h-8 w-48" value={editName} onChange={(e) => setEditName(e.target.value)} />
                    <Input className="h-8 w-40" value={editSpecialization} onChange={(e) => setEditSpecialization(e.target.value)} placeholder="Spec" />
                    <Input className="h-8 w-24" type="number" value={editChargeRate} onChange={(e) => setEditChargeRate(e.target.value === '' ? '' : Number(e.target.value))} placeholder="Rate" />
                    <Button size="sm" onClick={() => save(m.id)}>Save</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId('')}>Cancel</Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1">{m.name}</span>
                    <span className="text-muted-foreground">{m.specialization || ''}</span>
                    <Button size="sm" variant="outline" onClick={() => { setEditingId(m.id); setEditName(m.name || ''); setEditSpecialization(m.specialization || ''); setEditChargeRate(m.chargeRate ?? '') }}>Edit</Button>
                    <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(m.id)}>Delete</Button>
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
