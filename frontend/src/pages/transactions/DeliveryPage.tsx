import { useEffect, useMemo, useState } from 'react'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

type Option = { id: string; name?: string; ledgerName?: string; vehicleNumber?: string; itemName?: string; taxRate?: number }
type ItemRow = { productId: string; qty: number; rate: number; amount: number; gstTax?: number; gstAmount?: number }

export default function DeliveryPage() {
  const { selectedCompany } = useCompany()
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0,10))
  const [consumerId, setConsumerId] = useState('')
  const [deliveryManId, setDeliveryManId] = useState('')
  const [vehicleId, setVehicleId] = useState('')
  const [items, setItems] = useState<ItemRow[]>([])
  const [hamali, setHamali] = useState<number>(0)
  const [transport, setTransport] = useState<number>(0)
  const [other, setOther] = useState<number>(0)
  const [cashCollected, setCashCollected] = useState<number>(0)
  const [paymentMode, setPaymentMode] = useState('Cash')
  const [consumers, setConsumers] = useState<Option[]>([])
  const [deliveryMen, setDeliveryMen] = useState<Option[]>([])
  const [vehicles, setVehicles] = useState<Option[]>([])
  const [products, setProducts] = useState<Option[]>([])

  const loadMasters = async () => {
    if (!selectedCompany) return
    const [c, d, v, p] = await Promise.all([
      api.get(`/companies/${selectedCompany.id}/consumers`).then(r => r.ok ? r.json() : { data: [] }),
      api.get(`/companies/${selectedCompany.id}/delivery-men`).then(r => r.ok ? r.json() : { data: [] }),
      api.get(`/companies/${selectedCompany.id}/vehicles`).then(r => r.ok ? r.json() : { data: [] }),
      api.get(`/companies/${selectedCompany.id}/products`).then(r => r.ok ? r.json() : { data: [] })
    ])
    setConsumers((c.data || []).map((x: any) => ({ id: x.id, name: x.name })))
    setDeliveryMen((d.data || []).map((x: any) => ({ id: x.id, name: x.name })))
    setVehicles((v.data || []).map((x: any) => ({ id: x.id, name: x.vehicleNumber || x.name, vehicleNumber: x.vehicleNumber })))
    setProducts((p.data || []).map((x: any) => ({ id: x.id, itemName: x.itemName, taxRate: x.taxRate })))
  }

  useEffect(() => { loadMasters() }, [selectedCompany])

  const addItem = () => setItems(prev => [...prev, { productId: '', qty: 1, rate: 0, amount: 0 }])
  const removeItem = (idx: number) => setItems(prev => prev.filter((_, i) => i !== idx))
  const updateItem = (idx: number, patch: Partial<ItemRow>) => setItems(prev => prev.map((row, i) => i === idx ? recalcItem({ ...row, ...patch }) : row))

  const recalcItem = (row: ItemRow): ItemRow => {
    const prod = products.find(p => p.id === row.productId)
    const gstTax = prod?.taxRate ?? row.gstTax ?? 0
    const amount = Number((row.qty * row.rate).toFixed(2))
    const gstAmount = Number((amount * (gstTax || 0)).toFixed(2))
    return { ...row, amount, gstTax, gstAmount }
  }

  const itemsTotal = useMemo(() => items.reduce((s, it) => s + (it.amount || 0), 0), [items])
  const gstTotal = useMemo(() => items.reduce((s, it) => s + (it.gstAmount || 0), 0), [items])
  const chargesTotal = useMemo(() => (hamali || 0) + (transport || 0) + (other || 0), [hamali, transport, other])
  const grandTotal = useMemo(() => itemsTotal + gstTotal + chargesTotal, [itemsTotal, gstTotal, chargesTotal])

  const submit = async () => {
    if (!selectedCompany) return
    const payload = {
      date,
      consumerId,
      deliveryManId,
      vehicleId: vehicleId || undefined,
      items,
      charges: { hamali, transport, other },
      cashCollected,
      paymentMode
    }
    const res = await api.post(`/companies/${selectedCompany.id}/deliveries`, payload)
    if (res.ok) {
      const json = await res.json()
      alert(`Delivery created: ${json.data.id}`)
    } else {
      const txt = await res.text()
      alert(`Failed: ${res.status} ${txt}`)
    }
  }

  if (!selectedCompany) return <div className="p-6 text-sm text-muted-foreground">Select a company first.</div>

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-xl font-semibold">New Delivery</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="border rounded px-3 py-2" />
        </div>
        <div className="space-y-2">
          <label className="text-sm">Consumer</label>
          <select value={consumerId} onChange={(e) => setConsumerId(e.target.value)} className="border rounded px-3 py-2">
            <option value="">-- select --</option>
            {consumers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm">Delivery Man</label>
          <select value={deliveryManId} onChange={(e) => setDeliveryManId(e.target.value)} className="border rounded px-3 py-2">
            <option value="">-- select --</option>
            {deliveryMen.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm">Vehicle</label>
          <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className="border rounded px-3 py-2">
            <option value="">-- select --</option>
            {vehicles.map(v => <option key={v.id} value={v.id}>{v.vehicleNumber || v.name}</option>)}
          </select>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">Items</h3>
          <button className="px-3 py-1 bg-primary text-white rounded" onClick={addItem}>Add Item</button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="p-2">Product</th>
                <th className="p-2">Qty</th>
                <th className="p-2">Rate</th>
                <th className="p-2">Amount</th>
                <th className="p-2">GST%</th>
                <th className="p-2">GST Amt</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((row, i) => (
                <tr key={i}>
                  <td className="p-2">
                    <select value={row.productId} onChange={(e) => updateItem(i, { productId: e.target.value })} className="border rounded px-2 py-1">
                      <option value="">-- select --</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.itemName}</option>)}
                    </select>
                  </td>
                  <td className="p-2"><input type="number" value={row.qty} onChange={(e) => updateItem(i, { qty: Number(e.target.value) })} className="border rounded px-2 py-1 w-24" /></td>
                  <td className="p-2"><input type="number" value={row.rate} onChange={(e) => updateItem(i, { rate: Number(e.target.value) })} className="border rounded px-2 py-1 w-24" /></td>
                  <td className="p-2 w-24">{row.amount?.toFixed(2) ?? '0.00'}</td>
                  <td className="p-2 w-20">{((row.gstTax || 0) * 100).toFixed(0)}%</td>
                  <td className="p-2 w-24">{row.gstAmount?.toFixed(2) ?? '0.00'}</td>
                  <td className="p-2"><button className="text-red-600" onClick={() => removeItem(i)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <label className="text-sm">Hamali</label>
          <input type="number" value={hamali} onChange={(e) => setHamali(Number(e.target.value))} className="border rounded px-3 py-2" />
        </div>
        <div className="space-y-2">
          <label className="text-sm">Transport</label>
          <input type="number" value={transport} onChange={(e) => setTransport(Number(e.target.value))} className="border rounded px-3 py-2" />
        </div>
        <div className="space-y-2">
          <label className="text-sm">Other</label>
          <input type="number" value={other} onChange={(e) => setOther(Number(e.target.value))} className="border rounded px-3 py-2" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <label className="text-sm">Cash Collected</label>
          <input type="number" value={cashCollected} onChange={(e) => setCashCollected(Number(e.target.value))} className="border rounded px-3 py-2" />
        </div>
        <div className="space-y-2">
          <label className="text-sm">Payment Mode</label>
          <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="border rounded px-3 py-2">
            <option>Cash</option>
            <option>Cheque</option>
            <option>Online</option>
          </select>
        </div>
        <div className="space-y-2 p-3 border rounded">
          <div className="flex justify-between text-sm"><span>Items</span><span>{itemsTotal.toFixed(2)}</span></div>
          <div className="flex justify-between text-sm"><span>GST</span><span>{gstTotal.toFixed(2)}</span></div>
          <div className="flex justify-between text-sm"><span>Charges</span><span>{chargesTotal.toFixed(2)}</span></div>
          <div className="flex justify-between font-medium"><span>Grand Total</span><span>{grandTotal.toFixed(2)}</span></div>
        </div>
      </div>

      <div>
        <button className="px-4 py-2 bg-primary text-white rounded" onClick={submit}>Submit Delivery</button>
      </div>
    </div>
  )
}


