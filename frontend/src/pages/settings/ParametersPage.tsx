import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

type ParamsResponse = {
  success: boolean
  data: any
}

export default function ParametersPage() {
  const { selectedCompany } = useCompany()
  const [loading, setLoading] = useState(false)
  const [params, setParams] = useState<any>(null)

  const load = async () => {
    if (!selectedCompany) return
    setLoading(true)
    try {
      const res = await api.get(`/companies/${selectedCompany.id}/parameters`)
      if (res.ok) {
        const json: ParamsResponse = await res.json()
        setParams(json.data)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [selectedCompany])

  const save = async () => {
    if (!selectedCompany) return
    const res = await api.put(`/companies/${selectedCompany.id}/parameters`, params)
    if (res.ok) alert('Parameters saved')
    else alert('Failed to save parameters')
  }

  if (!selectedCompany) {
    return <div className="p-6 text-sm text-muted-foreground">Select a company first.</div>
  }

  if (loading || !params) {
    return <div className="p-6 text-sm text-muted-foreground">Loading parameters…</div>
  }

  const setField = (path: string[], value: any) => {
    setParams((prev: any) => {
      const next = { ...prev }
      let cursor = next
      for (let i = 0; i < path.length - 1; i++) {
        cursor[path[i]] = { ...cursor[path[i]] }
        cursor = cursor[path[i]]
      }
      cursor[path[path.length - 1]] = value
      return next
    })
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-semibold">Parameters</h1>

      <Card>
        <CardContent className="p-4 space-y-4">
          <h2 className="text-lg font-medium">BOD/EOD</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!params.bodEodConfig?.enableBodEod} onChange={(e) => setField(['bodEodConfig','enableBodEod'], e.target.checked)} />
              Enable BOD/EOD
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!params.bodEodConfig?.bodLocksTransactions} onChange={(e) => setField(['bodEodConfig','bodLocksTransactions'], e.target.checked)} />
              BOD locks transactions
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-4">
          <h2 className="text-lg font-medium">Stock</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!params.stockConfig?.allowNegativeStock} onChange={(e) => setField(['stockConfig','allowNegativeStock'], e.target.checked)} />
              Allow negative stock
            </label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-4">
          <h2 className="text-lg font-medium">Vouchers</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!params.voucherConfig?.enableBillwise} onChange={(e) => setField(['voucherConfig','enableBillwise'], e.target.checked)} />
              Enable bill-wise
            </label>
            <div>
              <label className="text-sm font-medium">Round off limit</label>
              <Input type="number" value={params.voucherConfig?.roundOffLimit ?? 0.5} onChange={(e) => setField(['voucherConfig','roundOffLimit'], Number(e.target.value))} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-4">
          <h2 className="text-lg font-medium">Delivery</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!params.deliveryConfig?.enableDeliveryModule} onChange={(e) => setField(['deliveryConfig','enableDeliveryModule'], e.target.checked)} />
              Enable delivery module
            </label>
            <div>
              <label className="text-sm font-medium">Delivery no. prefix</label>
              <Input value={params.deliveryConfig?.deliveryNoPrefix ?? ''} onChange={(e) => setField(['deliveryConfig','deliveryNoPrefix'], e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-4">
          <h2 className="text-lg font-medium">General</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label className="text-sm font-medium">Decimal places</label>
              <Input type="number" value={params.general?.decimalPlaces ?? 2} onChange={(e) => setField(['general','decimalPlaces'], Number(e.target.value))} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="pt-2">
        <Button onClick={save}>Save</Button>
      </div>
    </div>
  )
}



