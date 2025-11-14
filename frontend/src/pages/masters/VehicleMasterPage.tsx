import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

export default function VehicleMasterPage() {
  const { selectedCompany } = useCompany()
  const [items, setItems] = useState<any[]>([])

  const [vehicleNumber, setVehicleNumber] = useState('')
  const [vehicleType, setVehicleType] = useState('')
  const [capacity, setCapacity] = useState<number | ''>('')

  const [editingId, setEditingId] = useState('')
  const [editVehicleNumber, setEditVehicleNumber] = useState('')
  const [editVehicleType, setEditVehicleType] = useState('')
  const [editCapacity, setEditCapacity] = useState<number | ''>('')

  const load = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/vehicles`)
    if (res.ok) {
      const json = await res.json()
      setItems(json.data || [])
    }
  }

  useEffect(() => { load() }, [selectedCompany])

  const add = async () => {
    if (!selectedCompany) return
    if (!vehicleNumber) return alert('Vehicle number is required')
    const payload: any = {
      vehicleNumber,
      vehicleType: vehicleType || undefined,
      capacity: typeof capacity === 'number' ? capacity : undefined
    }
    const res = await api.post(`/companies/${selectedCompany.id}/vehicles`, payload)
    if (res.ok) {
      setVehicleNumber(''); setVehicleType(''); setCapacity('')
      await load()
    } else {
      alert('Failed to create vehicle')
    }
  }

  const save = async (id: string) => {
    if (!selectedCompany) return
    const payload: any = {
      vehicleNumber: editVehicleNumber,
      vehicleType: editVehicleType || undefined,
      capacity: typeof editCapacity === 'number' ? editCapacity : undefined
    }
    const res = await api.put(`/companies/${selectedCompany.id}/vehicles/${id}`, payload)
    if (res.ok) {
      setEditingId('')
      await load()
    } else {
      alert('Failed to update vehicle')
    }
  }

  const remove = async (id: string) => {
    if (!selectedCompany) return
    if (!confirm('Delete this vehicle?')) return
    const res = await api.delete(`/companies/${selectedCompany.id}/vehicles/${id}`)
    if (res.ok) await load()
    else alert('Failed to delete vehicle')
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Vehicle Master</h2>
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Vehicle Number *</label>
              <Input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} placeholder="KA-01-AB-1234" />
            </div>
            <div>
              <label className="text-sm font-medium">Type</label>
              <Input value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} placeholder="Truck/Van" />
            </div>
            <div>
              <label className="text-sm font-medium">Capacity</label>
              <Input type="number" value={capacity} onChange={(e) => setCapacity(e.target.value === '' ? '' : Number(e.target.value))} placeholder="0" />
            </div>
            <Button onClick={add}>Add Vehicle</Button>
          </div>
          <ul className="space-y-2 text-sm">
            {items.map((v: any) => (
              <li key={v.id} className="flex items-center gap-2">
                {editingId === v.id ? (
                  <>
                    <Input className="h-8 w-40" value={editVehicleNumber} onChange={(e) => setEditVehicleNumber(e.target.value)} />
                    <Input className="h-8 w-32" value={editVehicleType} onChange={(e) => setEditVehicleType(e.target.value)} placeholder="Type" />
                    <Input className="h-8 w-24" type="number" value={editCapacity} onChange={(e) => setEditCapacity(e.target.value === '' ? '' : Number(e.target.value))} placeholder="Cap" />
                    <Button size="sm" onClick={() => save(v.id)}>Save</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId('')}>Cancel</Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1">{v.vehicleNumber}</span>
                    <span className="text-muted-foreground">{v.vehicleType || ''}</span>
                    <Button size="sm" variant="outline" onClick={() => { setEditingId(v.id); setEditVehicleNumber(v.vehicleNumber || ''); setEditVehicleType(v.vehicleType || ''); setEditCapacity(v.capacity ?? '') }}>Edit</Button>
                    <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(v.id)}>Delete</Button>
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
