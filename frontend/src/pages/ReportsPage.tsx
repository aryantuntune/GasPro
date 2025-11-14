import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'
import { 
  BarChart3, 
  FileText, 
  TrendingUp,
  Download,
  Calendar,
  Filter
} from 'lucide-react'

export default function ReportsPage() {
  const { selectedCompany } = useCompany()
  const [activeReport, setActiveReport] = useState<'trial-balance' | 'balance-sheet' | 'profit-loss' | 'day-book'>('trial-balance')
  const [dateRange, setDateRange] = useState({
    startDate: '2024-04-01',
    endDate: new Date().toISOString().split('T')[0]
  })

  const reports = [
    {
      id: 'trial-balance',
      title: 'Trial Balance',
      description: 'Summary of all ledger balances',
      icon: BarChart3,
      color: 'bg-blue-500'
    },
    {
      id: 'balance-sheet',
      title: 'Balance Sheet',
      description: 'Assets, Liabilities, and Capital',
      icon: FileText,
      color: 'bg-green-500'
    },
    {
      id: 'profit-loss',
      title: 'Profit & Loss',
      description: 'Income and Expense statement',
      icon: TrendingUp,
      color: 'bg-purple-500'
    },
    {
      id: 'day-book',
      title: 'Day Book',
      description: 'Chronological transaction list',
      icon: Calendar,
      color: 'bg-orange-500'
    }
  ]

  // Mock data for demonstration
  const mockTrialBalance = [
    { ledger: 'Cash Account', debit: 25000, credit: 0 },
    { ledger: 'ICICI Bank', debit: 150000, credit: 0 },
    { ledger: 'Sales Account', debit: 0, credit: 500000 },
    { ledger: 'Purchase Account', debit: 300000, credit: 0 },
    { ledger: 'Rent Account', debit: 12000, credit: 0 },
  ]

  const mockBalanceSheet = {
    assets: [
      { name: 'Current Assets', amount: 175000, items: [
        { name: 'Cash Account', amount: 25000 },
        { name: 'ICICI Bank', amount: 150000 }
      ]},
      { name: 'Fixed Assets', amount: 500000, items: [
        { name: 'Plant & Machinery', amount: 500000 }
      ]}
    ],
    liabilities: [
      { name: 'Current Liabilities', amount: 50000, items: [
        { name: 'Creditors', amount: 50000 }
      ]},
      { name: 'Capital', amount: 625000, items: [
        { name: 'Capital Account', amount: 625000 }
      ]}
    ]
  }

  const mockProfitLoss = {
    income: [
      { name: 'Sales', amount: 500000 }
    ],
    expenses: [
      { name: 'Purchase', amount: 300000 },
      { name: 'Rent', amount: 12000 }
    ],
    netProfit: 188000
  }

  const mockDayBook = [
    { date: '2024-01-15', voucher: 'PAY-001', type: 'Payment', amount: 5000, narration: 'Office rent payment' },
    { date: '2024-01-14', voucher: 'REC-001', type: 'Receipt', amount: 12000, narration: 'Customer payment received' },
    { date: '2024-01-14', voucher: 'SAL-001', type: 'Sales', amount: 8500, narration: 'Goods sold to ABC Corp' },
  ]

  const handleGenerateReport = async () => {
    if (!selectedCompany) {
      alert('No company selected')
      return
    }

    try {
      let endpoint = ''
      let params = new URLSearchParams()

      switch (activeReport) {
        case 'trial-balance':
          endpoint = `/companies/${selectedCompany.id}/reports/trial-balance`
          break
        case 'balance-sheet':
          endpoint = `/companies/${selectedCompany.id}/reports/balance-sheet`
          break
        case 'profit-loss':
          endpoint = `/companies/${selectedCompany.id}/reports/profit-loss`
          params.append('fromDate', dateRange.startDate)
          params.append('toDate', dateRange.endDate)
          break
        case 'day-book':
          endpoint = `/companies/${selectedCompany.id}/reports/day-book`
          params.append('fromDate', dateRange.startDate)
          params.append('toDate', dateRange.endDate)
          break
        default:
          alert('Invalid report type')
          return
      }

      const url = params.toString() ? `${endpoint}?${params.toString()}` : endpoint
      const response = await api.get(url)

      if (response.ok) {
        const result = await response.json()
        console.log(`${activeReport} report generated successfully:`, result.data)
        alert('Report generated successfully!')
      } else {
        throw new Error('Failed to generate report')
      }
    } catch (error) {
      console.error('Failed to generate report:', error)
      alert('Failed to generate report. Please try again.')
    }
  }

  if (!selectedCompany) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">No Company Selected</h2>
        <p className="text-muted-foreground">Please select a company to view reports</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Reports</h1>
        <p className="text-muted-foreground">
          Generate and view financial reports
        </p>
      </div>

      {/* Report Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Report</CardTitle>
          <CardDescription>Choose the type of report to generate</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {reports.map((report) => (
              <div
                key={report.id}
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  activeReport === report.id
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50'
                }`}
                onClick={() => setActiveReport(report.id as any)}
              >
                <div className="flex items-center space-x-3 mb-2">
                  <div className={`p-2 rounded-lg ${report.color} text-white`}>
                    <report.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-medium">{report.title}</h3>
                </div>
                <p className="text-sm text-muted-foreground">{report.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Date Range and Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Report Parameters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div>
              <label className="text-sm font-medium">From Date</label>
              <Input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange({...dateRange, startDate: e.target.value})}
              />
            </div>
            <div>
              <label className="text-sm font-medium">To Date</label>
              <Input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange({...dateRange, endDate: e.target.value})}
              />
            </div>
            <div className="flex items-end space-x-2">
              <Button onClick={handleGenerateReport}>
                <BarChart3 className="h-4 w-4 mr-2" />
                Generate Report
              </Button>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Content */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>
                {reports.find(r => r.id === activeReport)?.title}
              </CardTitle>
              <CardDescription>
                {dateRange.startDate} to {dateRange.endDate}
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {activeReport === 'trial-balance' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4 font-medium text-sm text-muted-foreground">
                <div>Ledger</div>
                <div className="text-right">Debit</div>
                <div className="text-right">Credit</div>
              </div>
              {mockTrialBalance.map((item, index) => (
                <div key={index} className="grid grid-cols-3 gap-4 py-2 border-b">
                  <div className="font-medium">{item.ledger}</div>
                  <div className="text-right">{item.debit > 0 ? `₹${item.debit.toLocaleString()}` : '-'}</div>
                  <div className="text-right">{item.credit > 0 ? `₹${item.credit.toLocaleString()}` : '-'}</div>
                </div>
              ))}
              <div className="grid grid-cols-3 gap-4 py-2 font-bold border-t-2">
                <div>Total</div>
                <div className="text-right">₹{mockTrialBalance.reduce((sum, item) => sum + item.debit, 0).toLocaleString()}</div>
                <div className="text-right">₹{mockTrialBalance.reduce((sum, item) => sum + item.credit, 0).toLocaleString()}</div>
              </div>
            </div>
          )}

          {activeReport === 'balance-sheet' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold mb-4">Assets</h3>
                {mockBalanceSheet.assets.map((section, index) => (
                  <div key={index} className="mb-4">
                    <div className="font-medium text-sm text-muted-foreground">{section.name}</div>
                    <div className="ml-4 space-y-2">
                      {section.items.map((item, itemIndex) => (
                        <div key={itemIndex} className="flex justify-between">
                          <span>{item.name}</span>
                          <span>₹{item.amount.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between font-semibold border-t">
                      <span>Total {section.name}</span>
                      <span>₹{section.amount.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-4">Liabilities & Capital</h3>
                {mockBalanceSheet.liabilities.map((section, index) => (
                  <div key={index} className="mb-4">
                    <div className="font-medium text-sm text-muted-foreground">{section.name}</div>
                    <div className="ml-4 space-y-2">
                      {section.items.map((item, itemIndex) => (
                        <div key={itemIndex} className="flex justify-between">
                          <span>{item.name}</span>
                          <span>₹{item.amount.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between font-semibold border-t">
                      <span>Total {section.name}</span>
                      <span>₹{section.amount.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeReport === 'profit-loss' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">Income</h3>
                {mockProfitLoss.income.map((item, index) => (
                  <div key={index} className="flex justify-between py-2 border-b">
                    <span>{item.name}</span>
                    <span>₹{item.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-4">Expenses</h3>
                {mockProfitLoss.expenses.map((item, index) => (
                  <div key={index} className="flex justify-between py-2 border-b">
                    <span>{item.name}</span>
                    <span>₹{item.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-bold text-lg border-t-2 pt-4">
                <span>Net Profit</span>
                <span className="text-green-600">₹{mockProfitLoss.netProfit.toLocaleString()}</span>
              </div>
            </div>
          )}

          {activeReport === 'day-book' && (
            <div className="space-y-4">
              <div className="grid grid-cols-5 gap-4 font-medium text-sm text-muted-foreground">
                <div>Date</div>
                <div>Voucher</div>
                <div>Type</div>
                <div className="text-right">Amount</div>
                <div>Narration</div>
              </div>
              {mockDayBook.map((entry, index) => (
                <div key={index} className="grid grid-cols-5 gap-4 py-2 border-b">
                  <div>{entry.date}</div>
                  <div className="font-medium">{entry.voucher}</div>
                  <div>{entry.type}</div>
                  <div className="text-right">₹{entry.amount.toLocaleString()}</div>
                  <div className="text-sm text-muted-foreground">{entry.narration}</div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
