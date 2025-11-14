import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'
import { FileText, Plus, Minus } from 'lucide-react'

interface VoucherEntry {
  ledgerId: string
  amount: number
  type: 'Dr' | 'Cr'
  narration?: string
}

interface Ledger {
  id: string
  name: string
  groupName: string
  currentBalance: number
  balanceType: 'Dr' | 'Cr'
}

interface ProductOption {
  id: string
  itemName: string
  taxRate?: number
}

interface InventoryRow {
  productId: string
  qty: number
  rate: number
  amount: number
}

export default function VoucherEntryPage() {
  const { selectedCompany } = useCompany()
  const [voucherType, setVoucherType] = useState<'Payment' | 'Receipt' | 'Contra' | 'Journal' | 'Sales' | 'Purchase'>('Payment')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [narration, setNarration] = useState('')
  const [entries, setEntries] = useState<VoucherEntry[]>([
    { ledgerId: '', amount: 0, type: 'Dr', narration: '' },
    { ledgerId: '', amount: 0, type: 'Cr', narration: '' }
  ])
  const [ledgers, setLedgers] = useState<Ledger[]>([])
  const [loading, setLoading] = useState(false)
  const [products, setProducts] = useState<ProductOption[]>([])
  const [inventoryRows, setInventoryRows] = useState<InventoryRow[]>([])
  const [partyLedgerId, setPartyLedgerId] = useState<string>('')
  const [newRefName, setNewRefName] = useState<string>('')
  const [newRefAmount, setNewRefAmount] = useState<number>(0)
  const [outstandingBills, setOutstandingBills] = useState<Array<{ id: string; refName: string; pendingAmount: number }>>([])
  const [agstRefs, setAgstRefs] = useState<Record<string, number>>({})
  const [roundOffEnabled, setRoundOffEnabled] = useState<boolean>(false)
  const [roundOffLedgerId, setRoundOffLedgerId] = useState<string>('')

  const voucherTypes = [
    { value: 'Payment', label: 'Payment (F5)', description: 'Record payments made' },
    { value: 'Receipt', label: 'Receipt (F6)', description: 'Record money received' },
    { value: 'Contra', label: 'Contra (F4)', description: 'Transfer between accounts' },
    { value: 'Journal', label: 'Journal (F7)', description: 'General adjustments' },
    { value: 'Sales', label: 'Sales (F8)', description: 'Record sales transactions' },
    { value: 'Purchase', label: 'Purchase (F9)', description: 'Record purchase transactions' }
  ]

  // Load ledgers from comprehensive masters
  const loadLedgers = async () => {
    if (!selectedCompany) return

    try {
      setLoading(true)
      const response = await api.get(`/companies/${selectedCompany.id}/ledgers`)
      if (response.ok) {
        const result = await response.json()
        console.log('Loaded ledgers:', result.data)
        setLedgers(result.data || [])
      } else {
        console.error('Failed to load ledgers, response not ok:', response.status)
      }
    } catch (error) {
      console.error('Failed to load ledgers:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLedgers()
  }, [selectedCompany])

  // Load products for Sales/Purchase inventory grid
  const loadProducts = async () => {
    if (!selectedCompany) return
    try {
      const response = await api.get(`/companies/${selectedCompany.id}/products`)
      if (response.ok) {
        const json = await response.json()
        const items = (json.data || []).map((p: any) => ({ id: p.id, itemName: p.itemName, taxRate: p.taxRate }))
        setProducts(items)
      }
    } catch (e) {
      // ignore
    }
  }

  useEffect(() => { loadProducts() }, [selectedCompany])

  // Load outstanding bills when party ledger changes
  useEffect(() => {
    (async () => {
      if (!selectedCompany || !partyLedgerId) { setOutstandingBills([]); setAgstRefs({}); return }
      try {
        const res = await api.get(`/companies/${selectedCompany.id}/parties/${partyLedgerId}/outstanding-bills`)
        if (res.ok) {
          const json = await res.json()
          const list = (json.data || []).map((b: any) => ({ id: b.id, refName: b.refName, pendingAmount: b.pendingAmount }))
          setOutstandingBills(list)
        }
      } catch (_) {}
    })()
  }, [selectedCompany, partyLedgerId])

  const addEntry = () => {
    setEntries([...entries, { ledgerId: '', amount: 0, type: 'Dr', narration: '' }])
  }

  const removeEntry = (index: number) => {
    if (entries.length > 2) {
      setEntries(entries.filter((_, i) => i !== index))
    }
  }

  const updateEntry = (index: number, field: keyof VoucherEntry, value: any) => {
    const newEntries = [...entries]
    newEntries[index] = { ...newEntries[index], [field]: value }
    setEntries(newEntries)
  }

  const calculateTotals = () => {
    const totalDebits = entries
      .filter(entry => entry.type === 'Dr')
      .reduce((sum, entry) => sum + entry.amount, 0)
    
    const totalCredits = entries
      .filter(entry => entry.type === 'Cr')
      .reduce((sum, entry) => sum + entry.amount, 0)
    
    return { totalDebits, totalCredits, isBalanced: Math.abs(totalDebits - totalCredits) < 0.01 }
  }

  const { totalDebits, totalCredits, isBalanced } = calculateTotals()

  // Inventory helpers (Sales/Purchase only)
  const addInventoryRow = () => setInventoryRows(prev => [...prev, { productId: '', qty: 1, rate: 0, amount: 0 }])
  const removeInventoryRow = (index: number) => setInventoryRows(prev => prev.filter((_, i) => i !== index))
  const updateInventoryRow = (index: number, patch: Partial<InventoryRow>) => setInventoryRows(prev => prev.map((r, i) => i === index ? recalcInventoryRow({ ...r, ...patch }) : r))
  const recalcInventoryRow = (row: InventoryRow): InventoryRow => ({ ...row, amount: Number((row.qty * row.rate).toFixed(2)) })
  const itemsTotal = useMemo(() => inventoryRows.reduce((s, r) => s + (r.amount || 0), 0), [inventoryRows])

  // Round-off difference suggestion
  const diffAmount = useMemo(() => Number((totalDebits - totalCredits).toFixed(2)), [totalDebits, totalCredits])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isBalanced) {
      alert('Total debits must equal total credits')
      return
    }
    
    try {
      // Build bill allocations if applicable
      const billAllocations: Array<any> = []
      if (partyLedgerId) {
        if (newRefName && newRefAmount > 0) billAllocations.push({ type: 'NewRef', refName: newRefName, amount: newRefAmount })
        Object.entries(agstRefs).forEach(([billId, amount]) => {
          const amt = Number(amount)
          if (amt > 0) billAllocations.push({ type: 'AgstRef', billId, amount: amt })
        })
      }

      // Inventory items for Sales/Purchase
      const inventoryItems = (voucherType === 'Sales' || voucherType === 'Purchase')
        ? inventoryRows.filter(r => r.productId && r.qty > 0 && r.rate >= 0).map(r => ({
            stockItemId: r.productId,
            quantity: r.qty,
            rate: r.rate,
            amount: r.amount
          }))
        : undefined

      // Optional round-off entry
      let finalEntries = entries.filter(entry => entry.ledgerId && entry.amount > 0)
      if (roundOffEnabled && Math.abs(diffAmount) > 0.005 && roundOffLedgerId) {
        finalEntries = [...finalEntries, {
          ledgerId: roundOffLedgerId,
          amount: Math.abs(diffAmount),
          type: diffAmount > 0 ? 'Cr' : 'Dr',
          narration: 'Round Off'
        }]
      }

      const payload: any = {
        voucherType,
        date,
        narration,
        entries: finalEntries,
        inventoryItems,
        partyLedgerId: partyLedgerId || undefined,
        billAllocations: billAllocations.length ? billAllocations : undefined
      }

      const response = await api.post(`/companies/${selectedCompany.id}/vouchers`, payload)

      if (!response.ok) {
        throw new Error('Failed to create voucher')
      }

      const result = await response.json()
      console.log('Voucher created successfully:', result.data)
      
      // Reset form
      setEntries([
        { ledgerId: '', amount: 0, type: 'Dr', narration: '' },
        { ledgerId: '', amount: 0, type: 'Cr', narration: '' }
      ])
      setInventoryRows([])
      setPartyLedgerId('')
      setNewRefName('')
      setNewRefAmount(0)
      setAgstRefs({})
      setRoundOffEnabled(false)
      setRoundOffLedgerId('')
      setNarration('')
      
      alert('Voucher created successfully!')
    } catch (error) {
      console.error('Failed to create voucher:', error)
      alert('Failed to create voucher. Please try again.')
    }
  }

  if (!selectedCompany) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">No Company Selected</h2>
        <p className="text-muted-foreground">Please select a company to create vouchers</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
        <p className="mt-2 text-muted-foreground">Loading ledgers...</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Voucher Entry</h1>
        <p className="text-muted-foreground">
          Create and record financial transactions
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Voucher Type Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Voucher Type</CardTitle>
            <CardDescription>Select the type of transaction</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {voucherTypes.map((type) => (
                <div
                  key={type.value}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    voucherType === type.value
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  }`}
                  onClick={() => setVoucherType(type.value as any)}
                >
                  <h3 className="font-medium">{type.label}</h3>
                  <p className="text-sm text-muted-foreground">{type.description}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Voucher Details */}
        <Card>
          <CardHeader>
            <CardTitle>Voucher Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Date</label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium">Voucher Number</label>
                <Input
                  value={`${voucherType.toUpperCase()}-001/24-25`}
                  disabled
                  className="bg-muted"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Narration</label>
              <Input
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
                placeholder="Enter narration..."
              />
            </div>
          </CardContent>
        </Card>

        {/* Voucher Entries */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Voucher Entries</CardTitle>
                <CardDescription>Enter debit and credit entries</CardDescription>
              </div>
              <Button type="button" onClick={addEntry} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Entry
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {entries.map((entry, index) => (
                <div key={index} className="flex items-center space-x-4 p-4 border rounded-lg">
                  <div className="flex-1">
                    <label className="text-sm font-medium">Ledger</label>
                    <select
                      className="w-full px-3 py-2 border border-input bg-background rounded-md"
                      value={entry.ledgerId}
                      onChange={(e) => updateEntry(index, 'ledgerId', e.target.value)}
                    >
                      <option value="">Select a ledger...</option>
                      {ledgers.length === 0 ? (
                        <option value="" disabled>No ledgers available. Please create ledgers in Masters.</option>
                      ) : (
                        ledgers.map((ledger) => (
                          <option key={ledger.id} value={ledger.id}>
                            {ledger.name || 'Unnamed'} ({ledger.groupName || 'N/A'}) - Balance: ₹{(ledger.currentBalance || 0).toLocaleString()}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="w-32">
                    <label className="text-sm font-medium">Amount</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={entry.amount}
                      onChange={(e) => updateEntry(index, 'amount', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div className="w-24">
                    <label className="text-sm font-medium">Type</label>
                    <select
                      className="w-full h-10 px-3 border border-input rounded-md bg-background"
                      value={entry.type}
                      onChange={(e) => updateEntry(index, 'type', e.target.value as 'Dr' | 'Cr')}
                    >
                      <option value="Dr">Dr</option>
                      <option value="Cr">Cr</option>
                    </select>
                  </div>
                  <div className="w-32">
                    <label className="text-sm font-medium">Narration</label>
                    <Input
                      placeholder="Optional"
                      value={entry.narration || ''}
                      onChange={(e) => updateEntry(index, 'narration', e.target.value)}
                    />
                  </div>
                  {entries.length > 2 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeEntry(index)}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-6 p-4 bg-muted rounded-lg">
              <div className="flex justify-between items-center">
                <div className="flex space-x-8">
                  <div>
                    <span className="text-sm font-medium">Total Debits: </span>
                    <span className="font-semibold">₹{totalDebits.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-sm font-medium">Total Credits: </span>
                    <span className="font-semibold">₹{totalCredits.toFixed(2)}</span>
                  </div>
                </div>
                <div className={`text-sm font-medium ${isBalanced ? 'text-green-600' : 'text-red-600'}`}>
                  {isBalanced ? '✓ Balanced' : '✗ Not Balanced'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {(voucherType === 'Sales' || voucherType === 'Purchase') && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Inventory Items</CardTitle>
                  <CardDescription>Stock items for this voucher</CardDescription>
                </div>
                <Button type="button" onClick={addInventoryRow} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left">
                      <th className="p-2">Product</th>
                      <th className="p-2">Qty</th>
                      <th className="p-2">Rate</th>
                      <th className="p-2">Amount</th>
                      <th className="p-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventoryRows.map((row, i) => (
                      <tr key={i}>
                        <td className="p-2">
                          <select className="border rounded px-2 py-1" value={row.productId} onChange={(e) => updateInventoryRow(i, { productId: e.target.value })}>
                            <option value="">-- select --</option>
                            {products.map(p => <option key={p.id} value={p.id}>{p.itemName}</option>)}
                          </select>
                        </td>
                        <td className="p-2"><Input type="number" value={row.qty} onChange={(e) => updateInventoryRow(i, { qty: Number(e.target.value) })} /></td>
                        <td className="p-2"><Input type="number" value={row.rate} onChange={(e) => updateInventoryRow(i, { rate: Number(e.target.value) })} /></td>
                        <td className="p-2 w-24">{row.amount?.toFixed(2) ?? '0.00'}</td>
                        <td className="p-2"><Button type="button" variant="outline" size="sm" onClick={() => removeInventoryRow(i)}>Remove</Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 text-sm text-muted-foreground">Items Total: ₹{itemsTotal.toFixed(2)}</div>
            </CardContent>
          </Card>
        )}

        {partyLedgerId && (
          <Card>
            <CardHeader>
              <CardTitle>Bill Allocation</CardTitle>
              <CardDescription>Create new reference or settle against outstanding</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium">New Ref Name</label>
                  <Input value={newRefName} onChange={(e) => setNewRefName(e.target.value)} placeholder="e.g., INV-001" />
                </div>
                <div>
                  <label className="text-sm font-medium">New Ref Amount</label>
                  <Input type="number" value={newRefAmount} onChange={(e) => setNewRefAmount(parseFloat(e.target.value) || 0)} />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left">
                      <th className="p-2">Ref</th>
                      <th className="p-2">Pending</th>
                      <th className="p-2">Settle Amt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outstandingBills.map(b => (
                      <tr key={b.id}>
                        <td className="p-2">{b.refName}</td>
                        <td className="p-2">₹{Number(b.pendingAmount).toFixed(2)}</td>
                        <td className="p-2"><Input type="number" value={agstRefs[b.id] || 0} onChange={(e) => setAgstRefs(prev => ({ ...prev, [b.id]: parseFloat(e.target.value) || 0 }))} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <Button type="button" variant="outline">
            Save as Draft
          </Button>
          <Button type="submit" disabled={!isBalanced}>
            <FileText className="h-4 w-4 mr-2" />
            Create Voucher
          </Button>
        </div>
      </form>
    </div>
  )
}
