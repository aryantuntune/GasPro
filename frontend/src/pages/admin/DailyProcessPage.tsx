import { useEffect, useMemo, useState } from 'react'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

type Status = { bodCompleted: boolean; eodCompleted: boolean }

export default function DailyProcessPage() {
  const { selectedCompany } = useCompany()
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0,10))
  const [status, setStatus] = useState<Status | null>(null)
  const [loading, setLoading] = useState(false)

  const canOpen = useMemo(() => status && !status.bodCompleted, [status])
  const canClose = useMemo(() => status && status.bodCompleted && !status.eodCompleted, [status])

  const load = async () => {
    if (!selectedCompany) return
    setLoading(true)
    try {
      const res = await api.get(`/companies/${selectedCompany.id}/daily-processes/status?date=${encodeURIComponent(selectedDate)}`)
      if (res.ok) {
        const json = await res.json()
        setStatus(json.data as Status)
      }
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [selectedCompany, selectedDate])

  const executeBod = async () => {
    if (!selectedCompany) return
    if (!confirm(`Execute BOD for ${selectedDate}?`)) return
    const res = await api.post(`/companies/${selectedCompany.id}/daily-processes/bod`, { date: selectedDate })
    if (res.ok) { await load() } else { alert('BOD failed') }
  }

  const executeEod = async () => {
    if (!selectedCompany) return
    if (!confirm(`Execute EOD for ${selectedDate}? This will close the day.`)) return
    const res = await api.post(`/companies/${selectedCompany.id}/daily-processes/eod`, { date: selectedDate })
    if (res.ok) { await load() } else { alert('EOD failed') }
  }

  if (!selectedCompany) return <div className="p-6 text-sm text-muted-foreground">Select a company first.</div>

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <label className="text-sm">Date</label>
        <input
          type="date"
          className="border rounded px-3 py-2"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
        <span className="text-sm text-muted-foreground">
          {loading ? 'Loading…' : status ? (
            status.eodCompleted ? 'Closed (EOD done)' : status.bodCompleted ? 'Open (BOD done)' : 'Not opened'
          ) : '—'}
        </span>
      </div>

      <div className="flex gap-3">
        <button
          className="px-4 py-2 rounded bg-green-600 text-white disabled:opacity-50"
          onClick={executeBod}
          disabled={!canOpen || loading}
        >
          Execute BOD
        </button>
        <button
          className="px-4 py-2 rounded bg-red-600 text-white disabled:opacity-50"
          onClick={executeEod}
          disabled={!canClose || loading}
        >
          Execute EOD
        </button>
      </div>
    </div>
  )
}


