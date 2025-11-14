import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

export default function AreaMasterPage() {
  const { selectedCompany } = useCompany()
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [areaName, setAreaName] = useState('')
  const [coolieCharge, setCoolieCharge] = useState('')
  const [deliveryCharge, setDeliveryCharge] = useState('')
  const [activeFlag, setActiveFlag] = useState('Y')

  const [editingId, setEditingId] = useState('')
  const [editAreaName, setEditAreaName] = useState('')
  const [editCoolieCharge, setEditCoolieCharge] = useState('')
  const [editDeliveryCharge, setEditDeliveryCharge] = useState('')
  const [editActiveFlag, setEditActiveFlag] = useState('Y')

  const load = async () => {
    try {
      if (!selectedCompany) return
      const res = await api.get(`/companies/${selectedCompany.id}/areas`)
      if (res.ok) {
        const json = await res.json()
        setItems(json.data || [])
      }
    } catch (err) {
      console.error('Failed to load areas:', err)
    }
  }

  useEffect(() => { load() }, [selectedCompany])

  const add = async () => {
    if (!selectedCompany) return
    if (!areaName.trim()) {
      setMessage({ type: 'error', text: 'Area name is required' })
      return
    }

    setLoading(true)
    setMessage(null)
    try {
      const payload: any = {
        areaName: areaName.trim(),
        activeFlag
      }

      // Only include charges if they have values
      if (coolieCharge && coolieCharge.trim() !== '') {
        payload.coolieCharge = parseFloat(coolieCharge)
      }
      if (deliveryCharge && deliveryCharge.trim() !== '') {
        payload.deliveryCharge = parseFloat(deliveryCharge)
      }

      const res = await api.post(`/companies/${selectedCompany.id}/areas`, payload)
      if (res.ok) {
        setAreaName('')
        setCoolieCharge('')
        setDeliveryCharge('')
        setActiveFlag('Y')
        setMessage({ type: 'success', text: 'Area created successfully' })
        await load()
        setTimeout(() => setMessage(null), 3000)
      } else {
        const errorData = await res.json().catch(() => ({}))
        setMessage({ type: 'error', text: errorData.message || 'Failed to create area' })
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'An error occurred while creating area' })
    } finally {
      setLoading(false)
    }
  }

  const save = async (id: string) => {
    if (!selectedCompany) return
    if (!editAreaName.trim()) {
      setMessage({ type: 'error', text: 'Area name is required' })
      return
    }

    setLoading(true)
    setMessage(null)
    try {
      const payload: any = {
        areaName: editAreaName.trim(),
        activeFlag: editActiveFlag
      }

      // Only include charges if they have values
      if (editCoolieCharge && editCoolieCharge.trim() !== '') {
        payload.coolieCharge = parseFloat(editCoolieCharge)
      }
      if (editDeliveryCharge && editDeliveryCharge.trim() !== '') {
        payload.deliveryCharge = parseFloat(editDeliveryCharge)
      }

      const res = await api.put(`/companies/${selectedCompany.id}/areas/${id}`, payload)
      if (res.ok) {
        setEditingId('')
        setMessage({ type: 'success', text: 'Area updated successfully' })
        await load()
        setTimeout(() => setMessage(null), 3000)
      } else {
        const errorData = await res.json().catch(() => ({}))
        setMessage({ type: 'error', text: errorData.message || 'Failed to update area' })
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'An error occurred while updating area' })
    } finally {
      setLoading(false)
    }
  }

  const remove = async (id: string) => {
    if (!selectedCompany) return
    if (!confirm('Are you sure you want to delete this area?')) return

    setLoading(true)
    setMessage(null)
    try {
      const res = await api.delete(`/companies/${selectedCompany.id}/areas/${id}`)
      if (res.ok) {
        setMessage({ type: 'success', text: 'Area deleted successfully' })
        await load()
        setTimeout(() => setMessage(null), 3000)
      } else {
        const errorData = await res.json().catch(() => ({}))
        setMessage({ type: 'error', text: errorData.message || 'Failed to delete area' })
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'An error occurred while deleting area' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Area Master</h2>

      {message && (
        <div className={`mb-4 p-3 rounded-md ${message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-7 gap-2 items-end">
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Area Name *</label>
              <Input
                value={areaName}
                onChange={(e) => setAreaName(e.target.value)}
                placeholder="Enter area name"
                disabled={loading}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Coolie Charge (Optional)</label>
              <Input
                type="number"
                step="0.01"
                value={coolieCharge}
                onChange={(e) => setCoolieCharge(e.target.value)}
                placeholder="0.00"
                disabled={loading}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Delivery Charge (Optional)</label>
              <Input
                type="number"
                step="0.01"
                value={deliveryCharge}
                onChange={(e) => setDeliveryCharge(e.target.value)}
                placeholder="0.00"
                disabled={loading}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Active</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed"
                value={activeFlag}
                onChange={(e) => setActiveFlag(e.target.value)}
                disabled={loading}
              >
                <option value="Y">Yes</option>
                <option value="N">No</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <Button onClick={add} className="w-full" disabled={loading}>
                {loading ? 'Adding...' : 'Add Area'}
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-center p-2 w-16">#</th>
                  <th className="text-left p-2">Area Name</th>
                  <th className="text-right p-2">Coolie Charge</th>
                  <th className="text-right p-2">Delivery Charge</th>
                  <th className="text-center p-2">Active</th>
                  <th className="text-right p-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-muted-foreground">
                      No areas created yet. Add one to get started.
                    </td>
                  </tr>
                ) : items.map((a: any, index: number) => (
                  <tr key={a.id} className="border-b hover:bg-muted/50">
                    {editingId === a.id ? (
                      <>
                        <td className="p-2 text-center text-muted-foreground">{index + 1}</td>
                        <td className="p-2">
                          <Input className="h-8" value={editAreaName} onChange={(e) => setEditAreaName(e.target.value)} placeholder="Area Name" />
                        </td>
                        <td className="p-2">
                          <Input
                            type="number"
                            step="0.01"
                            className="h-8 text-right"
                            value={editCoolieCharge}
                            onChange={(e) => setEditCoolieCharge(e.target.value)}
                            placeholder="0.00"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            type="number"
                            step="0.01"
                            className="h-8 text-right"
                            value={editDeliveryCharge}
                            onChange={(e) => setEditDeliveryCharge(e.target.value)}
                            placeholder="0.00"
                          />
                        </td>
                        <td className="p-2">
                          <select
                            className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
                            value={editActiveFlag}
                            onChange={(e) => setEditActiveFlag(e.target.value)}
                          >
                            <option value="Y">Yes</option>
                            <option value="N">No</option>
                          </select>
                        </td>
                        <td className="p-2 text-right space-x-1">
                          <Button size="sm" onClick={() => save(a.id)}>Save</Button>
                          <Button size="sm" variant="outline" onClick={() => setEditingId('')}>Cancel</Button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="p-2 text-center text-muted-foreground">{index + 1}</td>
                        <td className="p-2">{a.areaName}</td>
                        <td className="p-2 text-right">{a.coolieCharge ? parseFloat(a.coolieCharge).toFixed(2) : '-'}</td>
                        <td className="p-2 text-right">{a.deliveryCharge ? parseFloat(a.deliveryCharge).toFixed(2) : '-'}</td>
                        <td className="p-2 text-center">
                          <span className={`inline-block px-2 py-1 rounded text-xs ${a.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {a.isActive ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="p-2 text-right space-x-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingId(a.id)
                              setEditAreaName(a.areaName || '')
                              setEditCoolieCharge(a.coolieCharge || '')
                              setEditDeliveryCharge(a.deliveryCharge || '')
                              setEditActiveFlag(a.activeFlag || 'Y')
                            }}
                          >
                            Edit
                          </Button>
                          <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(a.id)}>Delete</Button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
