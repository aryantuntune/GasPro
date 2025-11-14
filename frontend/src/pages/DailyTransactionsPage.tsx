import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'
import { Plus, Minus, DollarSign, TrendingUp, TrendingDown, ArrowRightLeft, FileText } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface Transaction {
  id?: string
  date: string
  type: 'Income' | 'Expense' | 'Transfer' | 'Other'
  description: string
  amount: number
  category: string
  paymentMethod: 'Cash' | 'Bank' | 'Card' | 'Other'
  reference?: string
  notes?: string
  stockItemId?: string
  quantity?: number
}

interface StockItem {
  id: string
  name: string
  groupName: string
  unit: string
  rate: number
  stock: number
}

export default function DailyTransactionsPage() {
  const { selectedCompany } = useCompany()
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [newTransaction, setNewTransaction] = useState<Transaction>({
    date: new Date().toISOString().split('T')[0],
    type: 'Income',
    description: '',
    amount: 0,
    category: '',
    paymentMethod: 'Cash',
    reference: '',
    notes: '',
    stockItemId: '',
    quantity: 0
  })
  const [isAdding, setIsAdding] = useState(false)
  const [stockItems, setStockItems] = useState<StockItem[]>([])

  const transactionTypes = [
    { value: 'Income', label: 'Income', icon: TrendingUp, color: 'text-green-600' },
    { value: 'Expense', label: 'Expense', icon: TrendingDown, color: 'text-red-600' },
    { value: 'Transfer', label: 'Transfer', icon: ArrowRightLeft, color: 'text-blue-600' },
    { value: 'Other', label: 'Other', icon: DollarSign, color: 'text-gray-600' }
  ]

  const incomeCategories = [
    'Sales', 'Service Revenue', 'Interest Income', 'Rental Income', 'Commission', 'Other Income'
  ]

  const expenseCategories = [
    'Office Supplies', 'Rent', 'Utilities', 'Salaries', 'Marketing', 'Travel', 'Meals', 'Other Expenses'
  ]

  const paymentMethods = [
    { value: 'Cash', label: 'Cash' },
    { value: 'Bank', label: 'Bank Transfer' },
    { value: 'Card', label: 'Card Payment' },
    { value: 'Other', label: 'Other' }
  ]

  // Load stock items from comprehensive masters
  const loadStockItems = async () => {
    if (!selectedCompany) return

    try {
      const response = await api.get(`/companies/${selectedCompany.id}/products`)
      if (response.ok) {
        const result = await response.json()
        setStockItems(result.data || [])
      }
    } catch (error) {
      console.error('Failed to load stock items:', error)
    }
  }

  const handleAddTransaction = async () => {
    if (!newTransaction.description || newTransaction.amount <= 0) {
      alert('Please fill in description and amount')
      return
    }

    if (!selectedCompany) {
      alert('No company selected')
      return
    }

    // Stock validation
    if (newTransaction.stockItemId && newTransaction.quantity) {
      const selectedItem = stockItems.find(item => item.id === newTransaction.stockItemId)
      if (selectedItem && newTransaction.quantity > selectedItem.stock) {
        alert(`Insufficient stock! Available: ${selectedItem.stock} ${selectedItem.unit}`)
        return
      }
    }

    try {
      const response = await api.post(`/companies/${selectedCompany.id}/transactions`, {
        date: new Date(newTransaction.date),
        type: newTransaction.type,
        description: newTransaction.description,
        amount: newTransaction.amount,
        category: newTransaction.category,
        paymentMethod: newTransaction.paymentMethod,
        reference: newTransaction.reference,
        notes: newTransaction.notes,
        stockItemId: newTransaction.stockItemId,
        quantity: newTransaction.quantity
      })

      if (!response.ok) {
        throw new Error('Failed to create transaction')
      }

      const result = await response.json()
      console.log('Transaction created successfully:', result.data)
      
          // Reset form
          setNewTransaction({
            date: new Date().toISOString().split('T')[0],
            type: 'Income',
            description: '',
            amount: 0,
            category: '',
            paymentMethod: 'Cash',
            reference: '',
            notes: '',
            stockItemId: '',
            quantity: 0
          })
      setIsAdding(false)
      
      // Reload transactions and stock items
      loadTransactions()
      loadStockItems()

      alert('Transaction created successfully!')
    } catch (error) {
      console.error('Failed to create transaction:', error)
      alert('Failed to create transaction. Please try again.')
    }
  }

  const loadTransactions = async () => {
    if (!selectedCompany) return

    try {
      const response = await api.get(`/companies/${selectedCompany.id}/transactions`)

      if (response.ok) {
        const result = await response.json()
        setTransactions(result.data || [])
      }
    } catch (error) {
      console.error('Failed to load transactions:', error)
    }
  }

  const handleDeleteTransaction = async (id: string) => {
    if (!selectedCompany) return
    if (!confirm('Are you sure you want to delete this transaction?')) return

    try {
      const response = await api.delete(`/companies/${selectedCompany.id}/transactions/${id}`)

          if (response.ok) {
            await loadTransactions()
            await loadStockItems()
            alert('Transaction deleted successfully!')
          } else {
            alert('Failed to delete transaction')
          }
    } catch (error) {
      console.error('Failed to delete transaction:', error)
      alert('Failed to delete transaction')
    }
  }

  const getCategories = () => {
    switch (newTransaction.type) {
      case 'Income':
        return incomeCategories
      case 'Expense':
        return expenseCategories
      default:
        return ['General']
    }
  }

  const calculateTotals = () => {
    const totalIncome = transactions
      .filter(t => t.type === 'Income')
      .reduce((sum, t) => sum + t.amount, 0)
    
    const totalExpense = transactions
      .filter(t => t.type === 'Expense')
      .reduce((sum, t) => sum + t.amount, 0)
    
    const netAmount = totalIncome - totalExpense
    
    return { totalIncome, totalExpense, netAmount }
  }

  const { totalIncome, totalExpense, netAmount } = calculateTotals()

  useEffect(() => {
    loadTransactions()
    loadStockItems()
  }, [selectedCompany])

  if (!selectedCompany) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-4">No Company Selected</h2>
        <p className="text-muted-foreground">Please select a company to record transactions</p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Daily Transactions</h1>
          <p className="text-muted-foreground">
            Record your daily business transactions (unbalanced entries allowed)
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate('/subscription-voucher')}>
            <FileText className="h-4 w-4 mr-2" />
            SV - Subscription Voucher
          </Button>
          <Button variant="outline" disabled>
            TV In
          </Button>
          <Button variant="outline" disabled>
            TV Out
          </Button>
          <Button variant="outline" disabled>
            CT In
          </Button>
          <Button variant="outline" disabled>
            CT Out
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Income</p>
                <p className="text-2xl font-bold text-green-600">₹{totalIncome.toFixed(2)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Expenses</p>
                <p className="text-2xl font-bold text-red-600">₹{totalExpense.toFixed(2)}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Net Amount</p>
                <p className={`text-2xl font-bold ${netAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ₹{netAmount.toFixed(2)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Transaction Form */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Add New Transaction</CardTitle>
              <CardDescription>Record a business transaction</CardDescription>
            </div>
            <Button onClick={() => setIsAdding(!isAdding)}>
              <Plus className="h-4 w-4 mr-2" />
              {isAdding ? 'Cancel' : 'Add Transaction'}
            </Button>
          </div>
        </CardHeader>
        
        {isAdding && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Date</label>
                <Input
                  type="date"
                  value={newTransaction.date}
                  onChange={(e) => setNewTransaction({...newTransaction, date: e.target.value})}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Transaction Type</label>
                <select
                  className="w-full h-10 px-3 border border-input rounded-md bg-background"
                  value={newTransaction.type}
                  onChange={(e) => setNewTransaction({...newTransaction, type: e.target.value as any})}
                >
                  {transactionTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Description</label>
              <Input
                placeholder="Enter transaction description..."
                value={newTransaction.description}
                onChange={(e) => setNewTransaction({...newTransaction, description: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-medium">Amount</label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={newTransaction.amount}
                  onChange={(e) => setNewTransaction({...newTransaction, amount: parseFloat(e.target.value) || 0})}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Stock Item (Optional)</label>
                <select
                  className="w-full h-10 px-3 border border-input rounded-md bg-background"
                  value={newTransaction.stockItemId || ''}
                  onChange={(e) => {
                    const selectedItem = stockItems.find(item => item.id === e.target.value)
                    setNewTransaction({
                      ...newTransaction, 
                      stockItemId: e.target.value,
                      amount: selectedItem ? selectedItem.rate * (newTransaction.quantity || 1) : newTransaction.amount
                    })
                  }}
                >
                  <option value="">Select stock item...</option>
                  {stockItems.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} - Stock: {item.stock} {item.unit} - Rate: ₹{item.rate}
                    </option>
                  ))}
                </select>
              </div>
              {newTransaction.stockItemId && (
                <div>
                  <label className="text-sm font-medium">Quantity</label>
                  <Input
                    type="number"
                    step="1"
                    placeholder="1"
                    value={newTransaction.quantity || 1}
                    onChange={(e) => {
                      const quantity = parseInt(e.target.value) || 1
                      const selectedItem = stockItems.find(item => item.id === newTransaction.stockItemId)
                      setNewTransaction({
                        ...newTransaction,
                        quantity,
                        amount: selectedItem ? selectedItem.rate * quantity : newTransaction.amount
                      })
                    }}
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Category</label>
                <select
                  className="w-full h-10 px-3 border border-input rounded-md bg-background"
                  value={newTransaction.category}
                  onChange={(e) => setNewTransaction({...newTransaction, category: e.target.value})}
                >
                  <option value="">Select category...</option>
                  {getCategories().map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Payment Method</label>
                <select
                  className="w-full h-10 px-3 border border-input rounded-md bg-background"
                  value={newTransaction.paymentMethod}
                  onChange={(e) => setNewTransaction({...newTransaction, paymentMethod: e.target.value as any})}
                >
                  {paymentMethods.map(method => (
                    <option key={method.value} value={method.value}>{method.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Reference (Optional)</label>
                <Input
                  placeholder="Invoice number, receipt number, etc."
                  value={newTransaction.reference}
                  onChange={(e) => setNewTransaction({...newTransaction, reference: e.target.value})}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Notes (Optional)</label>
                <Input
                  placeholder="Additional notes..."
                  value={newTransaction.notes}
                  onChange={(e) => setNewTransaction({...newTransaction, notes: e.target.value})}
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsAdding(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddTransaction}>
                Add Transaction
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Transactions List */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Your daily business transactions</CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="text-center py-8">
              <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No transactions recorded yet</p>
              <p className="text-sm text-muted-foreground">Click "Add Transaction" to get started</p>
            </div>
          ) : (
            <div className="space-y-4">
              {transactions.map((transaction) => {
                const typeConfig = transactionTypes.find(t => t.value === transaction.type)
                const Icon = typeConfig?.icon || DollarSign
                const colorClass = typeConfig?.color || 'text-gray-600'
                
                return (
                  <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className={`p-2 rounded-full bg-muted`}>
                        <Icon className={`h-4 w-4 ${colorClass}`} />
                      </div>
                      <div>
                        <p className="font-medium">{transaction.description}</p>
                        <p className="text-sm text-muted-foreground">
                          {transaction.category} • {transaction.paymentMethod} • {transaction.date}
                        </p>
                        {transaction.stockItemId && transaction.quantity && (
                          <p className="text-xs text-blue-600">
                            Stock Item: {stockItems.find(item => item.id === transaction.stockItemId)?.name} 
                            (Qty: {transaction.quantity})
                          </p>
                        )}
                        {transaction.reference && (
                          <p className="text-xs text-muted-foreground">Ref: {transaction.reference}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className={`font-semibold ${transaction.type === 'Income' ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.type === 'Income' ? '+' : '-'}₹{transaction.amount.toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground">{transaction.type}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteTransaction(transaction.id!)}
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
