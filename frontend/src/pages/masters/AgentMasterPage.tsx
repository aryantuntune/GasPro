import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

export default function AgentMasterPage() {
  const { selectedCompany } = useCompany()
  const [items, setItems] = useState<any[]>([])

  const [name, setName] = useState('')
  const [agentCode, setAgentCode] = useState('')
  const [commissionRate, setCommissionRate] = useState<number | ''>('')

  const [editingId, setEditingId] = useState('')
  const [editName, setEditName] = useState('')
  const [editAgentCode, setEditAgentCode] = useState('')
  const [editCommissionRate, setEditCommissionRate] = useState<number | ''>('')

  const load = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/agents`)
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
      agentCode: agentCode || undefined,
      commissionRate: typeof commissionRate === 'number' ? commissionRate : undefined
    }
    const res = await api.post(`/companies/${selectedCompany.id}/agents`, payload)
    if (res.ok) {
      setName(''); setAgentCode(''); setCommissionRate('')
      await load()
    } else {
      alert('Failed to create agent')
    }
  }

  const save = async (id: string) => {
    if (!selectedCompany) return
    const payload: any = {
      name: editName,
      agentCode: editAgentCode || undefined,
      commissionRate: typeof editCommissionRate === 'number' ? editCommissionRate : undefined
    }
    const res = await api.put(`/companies/${selectedCompany.id}/agents/${id}`, payload)
    if (res.ok) {
      setEditingId('')
      await load()
    } else {
      alert('Failed to update agent')
    }
  }

  const remove = async (id: string) => {
    if (!selectedCompany) return
    if (!confirm('Delete this agent?')) return
    const res = await api.delete(`/companies/${selectedCompany.id}/agents/${id}`)
    if (res.ok) await load()
    else alert('Failed to delete agent')
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Agents Master</h2>
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Name *</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
            </div>
            <div>
              <label className="text-sm font-medium">Code</label>
              <Input value={agentCode} onChange={(e) => setAgentCode(e.target.value)} placeholder="Code" />
            </div>
            <div>
              <label className="text-sm font-medium">Commission %</label>
              <Input type="number" value={commissionRate} onChange={(e) => setCommissionRate(e.target.value === '' ? '' : Number(e.target.value))} placeholder="0" />
            </div>
            <Button onClick={add}>Add Agent</Button>
          </div>
          <ul className="space-y-2 text-sm">
            {items.map((a: any) => (
              <li key={a.id} className="flex items-center gap-2">
                {editingId === a.id ? (
                  <>
                    <Input className="h-8 w-48" value={editName} onChange={(e) => setEditName(e.target.value)} />
                    <Input className="h-8 w-32" value={editAgentCode} onChange={(e) => setEditAgentCode(e.target.value)} placeholder="Code" />
                    <Input className="h-8 w-24" type="number" value={editCommissionRate} onChange={(e) => setEditCommissionRate(e.target.value === '' ? '' : Number(e.target.value))} placeholder="%" />
                    <Button size="sm" onClick={() => save(a.id)}>Save</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId('')}>Cancel</Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1">{a.name}</span>
                    <span className="text-muted-foreground">{typeof a.commissionRate === 'number' ? `${a.commissionRate}%` : ''}</span>
                    <Button size="sm" variant="outline" onClick={() => { setEditingId(a.id); setEditName(a.name || ''); setEditAgentCode(a.agentCode || ''); setEditCommissionRate(a.commissionRate ?? '') }}>Edit</Button>
                    <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(a.id)}>Delete</Button>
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
