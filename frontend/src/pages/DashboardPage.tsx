import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'
import { 
  FileText, 
  Users, 
  BarChart3, 
  TrendingUp,
  Package,
  DollarSign,
  TrendingDown
} from 'lucide-react'

export default function DashboardPage() {
  const { selectedCompany } = useCompany()
  const [dashboardStats, setDashboardStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const loadDashboardStats = async () => {
    if (!selectedCompany) return

    try {
      setLoading(true)
      const response = await api.get(`/companies/${selectedCompany.id}/dashboard`)

      if (response.ok) {
        const result = await response.json()
        setDashboardStats(result.data)
      }
    } catch (error) {
      console.error('Failed to load dashboard stats:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboardStats()
  }, [selectedCompany])

  if (!selectedCompany) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">No Company Selected</h2>
        <p className="text-muted-foreground">Please select a company to view the dashboard</p>
      </div>
    )
  }

  const quickActions = [
    {
      title: 'Create Voucher',
      description: 'Record a new transaction',
      icon: FileText,
      href: '/voucher-entry',
      color: 'bg-blue-500'
    },
    {
      title: 'Manage Masters',
      description: 'Ledgers, Groups, Items',
      icon: Users,
      href: '/masters',
      color: 'bg-green-500'
    },
    {
      title: 'View Reports',
      description: 'Financial statements',
      icon: BarChart3,
      href: '/reports',
      color: 'bg-purple-500'
    }
  ]

  const stats = [
    {
      title: 'Total Vouchers',
      value: dashboardStats?.totalVouchers?.toString() || '0',
      change: '+12%',
      icon: FileText,
      color: 'text-blue-600'
    },
    {
      title: 'Active Ledgers',
      value: dashboardStats?.totalLedgers?.toString() || '0',
      change: '+3',
      icon: Users,
      color: 'text-green-600'
    },
    {
      title: 'Monthly Revenue',
      value: `₹${dashboardStats?.monthlyIncome?.toLocaleString() || '0'}`,
      change: '+8.2%',
      icon: TrendingUp,
      color: 'text-green-600'
    },
    {
      title: 'Daily Transactions',
      value: dashboardStats?.totalTransactions?.toString() || '0',
      change: '+5',
      icon: Package,
      color: 'text-orange-600'
    }
  ]

  if (loading) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">Loading Dashboard...</h2>
        <p className="text-muted-foreground">Fetching your business data</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome to {selectedCompany.companyName}
        </p>
      </div>

      {/* Financial Summary */}
      {dashboardStats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Income</CardTitle>
              <DollarSign className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ₹{dashboardStats.monthlyIncome?.toLocaleString() || '0'}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monthly Expense</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                ₹{dashboardStats.monthlyExpense?.toLocaleString() || '0'}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${dashboardStats.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ₹{dashboardStats.netProfit?.toLocaleString() || '0'}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-green-600">{stat.change}</p>
                </div>
                <div className={`p-3 rounded-full bg-muted ${stat.color}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-2xl font-bold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {quickActions.map((action) => (
            <Card key={action.title} className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-lg ${action.color} text-white`}>
                    <action.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{action.title}</CardTitle>
                    <CardDescription>{action.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Button className="w-full" asChild>
                  <a href={action.href}>Get Started</a>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Latest voucher entries</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { id: '1', type: 'Payment', amount: '₹5,000', date: '2024-01-15' },
                { id: '2', type: 'Receipt', amount: '₹12,000', date: '2024-01-14' },
                { id: '3', type: 'Sales', amount: '₹8,500', date: '2024-01-14' },
              ].map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{transaction.type}</p>
                    <p className="text-sm text-muted-foreground">{transaction.date}</p>
                  </div>
                  <p className="font-semibold">{transaction.amount}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account Summary</CardTitle>
            <CardDescription>Key financial metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { label: 'Cash in Hand', value: '₹25,000', color: 'text-green-600' },
                { label: 'Bank Balance', value: '₹1,50,000', color: 'text-blue-600' },
                { label: 'Receivables', value: '₹45,000', color: 'text-orange-600' },
                { label: 'Payables', value: '₹12,000', color: 'text-red-600' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{item.label}</span>
                  <span className={`font-semibold ${item.color}`}>{item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
