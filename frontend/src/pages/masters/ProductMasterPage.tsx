import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'
import { Loader2, Package, Plus, RefreshCw, AlertCircle, CheckCircle2, Pencil, Trash2 } from 'lucide-react'

interface ProductCategory {
  ProductCategoryID: number
  ProductCategoryName: string
  ActiveFlag: string
}

interface ProductSubCategory {
  ProductCategoryID: number
  SubProductCategoryID: number
  SubProductCategoryName: string
  ActiveFlag: string
}

interface ProductParent {
  ProductCategoryID: number
  ProductParentID: number
  ProductParentName: string
}

interface Manufacturer {
  ManufacturerID: number
  ManufacturerName: string
  ActiveFlag: string
}

interface Account {
  AccCode: number
  AccName: string
  GroupCode: number
  IsPurchaseAccount: boolean
  IsSalesAccount: boolean
}

export default function ProductMasterPage() {
  const { selectedCompany } = useCompany()
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)

  // Master data
  const [productCategories, setProductCategories] = useState<ProductCategory[]>([])
  const [productSubCategories, setProductSubCategories] = useState<ProductSubCategory[]>([])
  const [productParents, setProductParents] = useState<ProductParent[]>([])
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loadingError, setLoadingError] = useState<string>('')

  // Product Parent form
  const [ppProductCategoryId, setPpProductCategoryId] = useState<number>(0)
  const [ppProductParentName, setPpProductParentName] = useState('')

  // Product form - Required fields
  const [productName, setProductName] = useState('')
  const [packing, setPacking] = useState<number>(1)
  const [unitOfMeasure, setUnitOfMeasure] = useState('KG')
  const [productCategoryId, setProductCategoryId] = useState<number>(0)
  const [subProductCategoryId, setSubProductCategoryId] = useState<number>(0)
  const [productParentId, setProductParentId] = useState<number>(0)
  const [openingStock, setOpeningStock] = useState<number>(0)
  const [closingStock, setClosingStock] = useState<number>(0)
  const [purAccCode, setPurAccCode] = useState<number>(0)
  const [salesAccCode, setSalesAccCode] = useState<number>(0)

  // Product form - Optional fields
  const [manufacturerId, setManufacturerId] = useState<number>(0)
  const [purchaseRate, setPurchaseRate] = useState<number | ''>('')
  const [salesRate, setSalesRate] = useState<number | ''>('')
  const [mrp, setMrp] = useState<number | ''>('')
  const [gstTax, setGstTax] = useState<number | ''>('')
  const [hsnSac, setHsnSac] = useState('')
  const [productType, setProductType] = useState('')
  const [taxType, setTaxType] = useState('')
  const [activeFlag, setActiveFlag] = useState('Y')

  const loadMasterData = async () => {
    if (!selectedCompany) return

    setLoading(true)
    setLoadingError('')

    try {
      const [
        resProductCategories,
        resProductSubCategories,
        resProductParents,
        resManufacturers,
        resAccounts
      ] = await Promise.all([
        api.get('/productCategories'),
        api.get('/productSubCategories'),
        api.get('/productParents'),
        api.get(`/companies/${selectedCompany.id}/manufacturers`), // TODO: Update this route too
        api.get('/accounts')
      ])

      if (resProductCategories.ok) {
        const data = await resProductCategories.json()
        setProductCategories(data.data || [])
      }

      if (resProductSubCategories.ok) {
        const data = await resProductSubCategories.json()
        setProductSubCategories(data.data || [])
      }

      if (resProductParents.ok) {
        const data = await resProductParents.json()
        setProductParents(data.data || [])
      }

      if (resManufacturers.ok) {
        const data = await resManufacturers.json()
        setManufacturers(data.data || [])
      }

      if (resAccounts.ok) {
        const data = await resAccounts.json()
        const accountsList = data.data || []
        console.log('Accounts loaded:', accountsList.length)
        console.log('Purchase accounts:', accountsList.filter((a: Account) => a.IsPurchaseAccount).length)
        console.log('Sales accounts:', accountsList.filter((a: Account) => a.IsSalesAccount).length)
        setAccounts(accountsList)
      } else {
        setLoadingError('Failed to load accounts. Please check account master.')
      }

    } catch (error) {
      console.error('Error loading master data:', error)
      setLoadingError(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  const loadProducts = async () => {
    if (!selectedCompany) return

    try {
      const res = await api.get(`/companies/${selectedCompany.id}/products`)
      if (res.ok) {
        const json = await res.json()
        setItems(json.data || [])
      }
    } catch (error) {
      console.error('Error loading products:', error)
    }
  }

  useEffect(() => {
    loadMasterData()
    loadProducts()
  }, [selectedCompany])

  // Auto-update closing stock
  useEffect(() => {
    setClosingStock(openingStock)
  }, [openingStock])

  // Filtered data
  const filteredSubCategories = productSubCategories.filter(
    sub => sub.ProductCategoryID === productCategoryId && sub.ActiveFlag === 'Y'
  )

  const filteredProductParents = productParents.filter(
    parent => parent.ProductCategoryID === productCategoryId
  )

  const purchaseAccounts = accounts.filter(acc => acc.IsPurchaseAccount)
  const salesAccounts = accounts.filter(acc => acc.IsSalesAccount)

  const resetProductForm = () => {
    setProductName('')
    setPacking(1)
    setUnitOfMeasure('KG')
    setProductCategoryId(0)
    setSubProductCategoryId(0)
    setProductParentId(0)
    setOpeningStock(0)
    setClosingStock(0)
    setPurAccCode(0)
    setSalesAccCode(0)
    setManufacturerId(0)
    setPurchaseRate('')
    setSalesRate('')
    setMrp('')
    setGstTax('')
    setHsnSac('')
    setProductType('')
    setTaxType('')
    setActiveFlag('Y')
  }

  const resetParentForm = () => {
    setPpProductCategoryId(0)
    setPpProductParentName('')
  }

  const validateProductForm = () => {
    if (!productName.trim()) {
      alert('Product name is required')
      return false
    }
    if (packing <= 0) {
      alert('Packing must be greater than 0')
      return false
    }
    if (productCategoryId <= 0) {
      alert('Product category is required')
      return false
    }
    if (subProductCategoryId <= 0) {
      alert('Sub product category is required')
      return false
    }
    if (productParentId <= 0) {
      alert('Product parent is required')
      return false
    }
    if (purAccCode <= 0) {
      alert('Purchase account is required')
      return false
    }
    if (salesAccCode <= 0) {
      alert('Sales account is required')
      return false
    }
    return true
  }

  const addProductParent = async () => {
    if (ppProductCategoryId <= 0) {
      alert('Product category is required')
      return
    }
    if (!ppProductParentName.trim()) {
      alert('Product parent name is required')
      return
    }

    setSubmitting(true)
    try {
      const res = await api.post('/productParents', {
        productCategoryId: ppProductCategoryId,
        productParentName: ppProductParentName.trim()
      })

      if (res.ok) {
        resetParentForm()
        await loadMasterData()
        alert('Product parent created successfully!')
      } else {
        const error = await res.json()
        alert(`Failed: ${error.error?.message || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error creating product parent:', error)
      alert('An error occurred while creating the product parent')
    } finally {
      setSubmitting(false)
    }
  }

  const addProduct = async () => {
    if (!selectedCompany || !validateProductForm()) return

    const purAccount = accounts.find(acc => acc.AccCode === purAccCode)
    const salesAccount = accounts.find(acc => acc.AccCode === salesAccCode)

    const payload = {
      productName: productName.trim(),
      packing,
      unitOfMeasure: unitOfMeasure.trim(),
      productCategoryId,
      subProductCategoryId,
      productParentId,
      openingStock,
      closingStock,
      purAccCode,
      purAccName: purAccount?.AccName || '',
      salesAccCode,
      salesAccName: salesAccount?.AccName || '',
      activeFlag,
      ...(manufacturerId > 0 && { manufacturerId }),
      ...(typeof purchaseRate === 'number' && { purchaseRate }),
      ...(typeof salesRate === 'number' && { salesRate }),
      ...(typeof mrp === 'number' && { mrp }),
      ...(typeof gstTax === 'number' && { gstTax }),
      ...(hsnSac.trim() && { hsnSac: hsnSac.trim() }),
      ...(productType.trim() && { productType: productType.trim() }),
      ...(taxType.trim() && { taxType: taxType.trim() })
    }

    setSubmitting(true)
    try {
      if (editingId) {
        // Update existing product
        const res = await api.put(`/companies/${selectedCompany.id}/products/${editingId}`, payload)
        if (res.ok) {
          resetProductForm()
          setEditingId(null)
          await loadProducts()
          alert('Product updated successfully!')
        } else {
          const errorText = await res.text()
          alert(`Failed to update product: ${errorText}`)
        }
      } else {
        // Create new product
        const res = await api.post(`/companies/${selectedCompany.id}/products`, payload)
        if (res.ok) {
          resetProductForm()
          await loadProducts()
          alert('Product created successfully!')
        } else {
          const errorText = await res.text()
          alert(`Failed to create product: ${errorText}`)
        }
      }
    } catch (error) {
      console.error('Error saving product:', error)
      alert('An error occurred while saving the product')
    } finally {
      setSubmitting(false)
    }
  }

  const editProduct = (item: any) => {
    setEditingId(item.ProductID)
    setProductName(item.ProductName || '')
    setPacking(item.Packing || 1)
    setUnitOfMeasure(item.UnitOfMeasure || 'KG')
    setProductCategoryId(item.ProductCategoryID || 0)
    setSubProductCategoryId(item.SubProductCategoryID || 0)
    setProductParentId(item.ProductParentID || 0)
    setOpeningStock(item.OpeningStock || 0)
    setClosingStock(item.ClosingStock || 0)
    setPurAccCode(item.PurAccCode || 0)
    setSalesAccCode(item.SalesAccCode || 0)
    setManufacturerId(item.ManufacturerID || 0)
    setPurchaseRate(item.PurchaseRate || '')
    setSalesRate(item.SalesRate || '')
    setMrp(item.MRP || '')
    setGstTax(item.GSTTax || '')
    setHsnSac(item.HSNSACCode || '')
    setProductType(item.ProductType || '')
    setTaxType(item.TaxType || '')
    setActiveFlag(item.ActiveFlag || 'Y')

    // Scroll to top to show the form
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const deleteProduct = async (productId: number, productName: string) => {
    if (!selectedCompany) return

    if (!confirm(`Are you sure you want to delete "${productName}"?`)) {
      return
    }

    try {
      const res = await api.delete(`/companies/${selectedCompany.id}/products/${productId}`)
      if (res.ok) {
        await loadProducts()
        alert('Product deleted successfully!')
      } else {
        const errorText = await res.text()
        alert(`Failed to delete product: ${errorText}`)
      }
    } catch (error) {
      console.error('Error deleting product:', error)
      alert('An error occurred while deleting the product')
    }
  }

  const cancelEdit = () => {
    setEditingId(null)
    resetProductForm()
  }

  if (loading && accounts.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
          <p className="text-gray-600">Loading product master data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Package className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Product Master</h1>
            <p className="text-sm text-gray-500 mt-1">Manage products and product categories</p>
          </div>
        </div>
        <Button
          onClick={() => { loadMasterData(); loadProducts(); }}
          variant="outline"
          className="gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Products</p>
                <p className="text-2xl font-bold text-gray-900">{items.length}</p>
              </div>
              <Package className="w-8 h-8 text-blue-500 opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Accounts</p>
                <p className="text-2xl font-bold text-gray-900">{accounts.length}</p>
              </div>
              {accounts.length > 0 ? (
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              ) : (
                <AlertCircle className="w-8 h-8 text-red-500" />
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-gray-600">Purchase Accounts</p>
              <p className="text-2xl font-bold text-gray-900">{purchaseAccounts.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-gray-600">Sales Accounts</p>
              <p className="text-2xl font-bold text-gray-900">{salesAccounts.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Error Alert */}
      {loadingError && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-md flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-800">Error Loading Data</p>
            <p className="text-sm text-red-700 mt-1">{loadingError}</p>
          </div>
        </div>
      )}

      {/* Main Content Tabs */}
      <Tabs defaultValue="product" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="product" className="gap-2">
            <Plus className="w-4 h-4" />
            Create Product
          </TabsTrigger>
          <TabsTrigger value="parent" className="gap-2">
            <Plus className="w-4 h-4" />
            Create Parent
          </TabsTrigger>
        </TabsList>

        {/* Product Creation Tab */}
        <TabsContent value="product" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">
                {editingId ? 'Edit Product Information' : 'New Product Information'}
              </CardTitle>
              {editingId && (
                <p className="text-sm text-blue-600 mt-2">
                  Editing Product ID: {editingId}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Basic Information */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b">
                  Basic Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Product Name <span className="text-red-600">*</span>
                    </label>
                    <Input
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      placeholder="Enter product name"
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Packing <span className="text-red-600">*</span>
                    </label>
                    <Input
                      type="number"
                      value={packing}
                      onChange={(e) => setPacking(Number(e.target.value))}
                      min="0.001"
                      step="0.001"
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Unit <span className="text-red-600">*</span>
                    </label>
                    <select
                      className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      value={unitOfMeasure}
                      onChange={(e) => setUnitOfMeasure(e.target.value)}
                    >
                      <option value="KG">KG</option>
                      <option value="LTR">LTR</option>
                      <option value="PCS">PCS</option>
                      <option value="BOX">BOX</option>
                      <option value="BAG">BAG</option>
                      <option value="UNIT">UNIT</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Category Information */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b">
                  Category Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Product Category <span className="text-red-600">*</span>
                    </label>
                    <select
                      className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      value={productCategoryId}
                      onChange={(e) => {
                        setProductCategoryId(Number(e.target.value))
                        setSubProductCategoryId(0)
                        setProductParentId(0)
                      }}
                    >
                      <option value={0}>Select Category</option>
                      {productCategories.filter(cat => cat.ActiveFlag === 'Y').map((cat) => (
                        <option key={cat.ProductCategoryID} value={cat.ProductCategoryID}>
                          {cat.ProductCategoryName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sub Category <span className="text-red-600">*</span>
                    </label>
                    <select
                      className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                      value={subProductCategoryId}
                      onChange={(e) => setSubProductCategoryId(Number(e.target.value))}
                      disabled={!productCategoryId}
                    >
                      <option value={0}>Select Sub Category</option>
                      {filteredSubCategories.map((subCat) => (
                        <option key={subCat.SubProductCategoryID} value={subCat.SubProductCategoryID}>
                          {subCat.SubProductCategoryName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Product Parent <span className="text-red-600">*</span>
                    </label>
                    <select
                      className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                      value={productParentId}
                      onChange={(e) => setProductParentId(Number(e.target.value))}
                      disabled={!productCategoryId}
                    >
                      <option value={0}>Select Product Parent</option>
                      {filteredProductParents.map((parent) => (
                        <option key={parent.ProductParentID} value={parent.ProductParentID}>
                          {parent.ProductParentName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Manufacturer
                    </label>
                    <select
                      className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      value={manufacturerId}
                      onChange={(e) => setManufacturerId(Number(e.target.value))}
                    >
                      <option value={0}>None</option>
                      {manufacturers.filter(m => m.ActiveFlag === 'Y').map((m) => (
                        <option key={m.ManufacturerID} value={m.ManufacturerID}>
                          {m.ManufacturerName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Account Information */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b">
                  Account Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Purchase Account <span className="text-red-600">*</span>
                    </label>
                    <select
                      className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      value={purAccCode}
                      onChange={(e) => setPurAccCode(Number(e.target.value))}
                    >
                      <option value={0}>Select Purchase Account</option>
                      {purchaseAccounts.length === 0 ? (
                        <option disabled>No purchase accounts available - Check Account Master</option>
                      ) : (
                        purchaseAccounts.map((acc) => (
                          <option key={acc.AccCode} value={acc.AccCode}>
                            {acc.AccCode} - {acc.AccName}
                          </option>
                        ))
                      )}
                    </select>
                    {purchaseAccounts.length === 0 && (
                      <p className="text-xs text-red-600 mt-1">
                        No purchase accounts found. Please create accounts in Group 401.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sales Account <span className="text-red-600">*</span>
                    </label>
                    <select
                      className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      value={salesAccCode}
                      onChange={(e) => setSalesAccCode(Number(e.target.value))}
                    >
                      <option value={0}>Select Sales Account</option>
                      {salesAccounts.length === 0 ? (
                        <option disabled>No sales accounts available - Check Account Master</option>
                      ) : (
                        salesAccounts.map((acc) => (
                          <option key={acc.AccCode} value={acc.AccCode}>
                            {acc.AccCode} - {acc.AccName}
                          </option>
                        ))
                      )}
                    </select>
                    {salesAccounts.length === 0 && (
                      <p className="text-xs text-red-600 mt-1">
                        No sales accounts found. Please create accounts in Group 301.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Stock & Pricing */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b">
                  Stock & Pricing
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Opening Stock <span className="text-red-600">*</span>
                    </label>
                    <Input
                      type="number"
                      value={openingStock}
                      onChange={(e) => setOpeningStock(Number(e.target.value))}
                      min="0"
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Closing Stock <span className="text-red-600">*</span>
                    </label>
                    <Input
                      type="number"
                      value={closingStock}
                      onChange={(e) => setClosingStock(Number(e.target.value))}
                      min="0"
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Purchase Rate
                    </label>
                    <Input
                      type="number"
                      value={purchaseRate}
                      onChange={(e) => setPurchaseRate(e.target.value === '' ? '' : Number(e.target.value))}
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sales Rate
                    </label>
                    <Input
                      type="number"
                      value={salesRate}
                      onChange={(e) => setSalesRate(e.target.value === '' ? '' : Number(e.target.value))}
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      MRP
                    </label>
                    <Input
                      type="number"
                      value={mrp}
                      onChange={(e) => setMrp(e.target.value === '' ? '' : Number(e.target.value))}
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      GST Tax %
                    </label>
                    <Input
                      type="number"
                      value={gstTax}
                      onChange={(e) => setGstTax(e.target.value === '' ? '' : Number(e.target.value))}
                      min="0"
                      max="100"
                      step="0.01"
                      placeholder="0.00"
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      HSN/SAC Code
                    </label>
                    <Input
                      value={hsnSac}
                      onChange={(e) => setHsnSac(e.target.value)}
                      placeholder="HSN/SAC"
                      maxLength={20}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Product Type
                    </label>
                    <select
                      className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      value={productType}
                      onChange={(e) => setProductType(e.target.value)}
                    >
                      <option value="">None</option>
                      <option value="G">Goods</option>
                      <option value="S">Service</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tax Type
                    </label>
                    <select
                      className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      value={taxType}
                      onChange={(e) => setTaxType(e.target.value)}
                    >
                      <option value="">None</option>
                      <option value="I">Inclusive</option>
                      <option value="E">Exclusive</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Active
                    </label>
                    <select
                      className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                      value={activeFlag}
                      onChange={(e) => setActiveFlag(e.target.value)}
                    >
                      <option value="Y">Yes</option>
                      <option value="N">No</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4 border-t">
                <Button
                  onClick={addProduct}
                  disabled={submitting || purchaseAccounts.length === 0 || salesAccounts.length === 0}
                  className={editingId ? "bg-blue-600 hover:bg-blue-700 gap-2" : "bg-green-600 hover:bg-green-700 gap-2"}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {editingId ? 'Updating...' : 'Creating...'}
                    </>
                  ) : (
                    <>
                      {editingId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      {editingId ? 'Update Product' : 'Create Product'}
                    </>
                  )}
                </Button>
                {editingId && (
                  <Button onClick={cancelEdit} variant="outline">
                    Cancel Edit
                  </Button>
                )}
                <Button onClick={resetProductForm} variant="outline">
                  Reset Form
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Products List */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Existing Products ({items.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {items.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Package className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>No products found. Create your first product above.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="text-left p-3 font-semibold">Product Name</th>
                        <th className="text-left p-3 font-semibold">Packing</th>
                        <th className="text-left p-3 font-semibold">Unit</th>
                        <th className="text-right p-3 font-semibold">Stock</th>
                        <th className="text-right p-3 font-semibold">Sales Rate</th>
                        <th className="text-center p-3 font-semibold">Active</th>
                        <th className="text-center p-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {items.map((item) => (
                        <tr key={item.ProductID} className="hover:bg-gray-50">
                          <td className="p-3 font-medium">{item.ProductName}</td>
                          <td className="p-3">{item.Packing}</td>
                          <td className="p-3">{item.UnitOfMeasure}</td>
                          <td className="p-3 text-right">{item.OpeningStock}</td>
                          <td className="p-3 text-right">
                            {item.SalesRate ? `₹${Number(item.SalesRate).toFixed(2)}` : '-'}
                          </td>
                          <td className="p-3 text-center">
                            <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                              item.ActiveFlag === 'Y'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {item.ActiveFlag === 'Y' ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                onClick={() => editProduct(item)}
                                variant="outline"
                                size="sm"
                                className="gap-1"
                              >
                                <Pencil className="w-3 h-3" />
                                Edit
                              </Button>
                              <Button
                                onClick={() => deleteProduct(item.ProductID, item.ProductName)}
                                variant="outline"
                                size="sm"
                                className="gap-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Product Parent Creation Tab */}
        <TabsContent value="parent" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">New Product Parent</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Category <span className="text-red-600">*</span>
                  </label>
                  <select
                    className="w-full h-10 px-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    value={ppProductCategoryId}
                    onChange={(e) => setPpProductCategoryId(Number(e.target.value))}
                  >
                    <option value={0}>Select Category</option>
                    {productCategories.filter(cat => cat.ActiveFlag === 'Y').map((cat) => (
                      <option key={cat.ProductCategoryID} value={cat.ProductCategoryID}>
                        {cat.ProductCategoryName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Parent Name <span className="text-red-600">*</span>
                  </label>
                  <Input
                    value={ppProductParentName}
                    onChange={(e) => setPpProductParentName(e.target.value)}
                    placeholder="Enter product parent name"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <Button
                  onClick={addProductParent}
                  disabled={submitting}
                  className="bg-purple-600 hover:bg-purple-700 gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Create Product Parent
                    </>
                  )}
                </Button>
                <Button onClick={resetParentForm} variant="outline">
                  Reset Form
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Product Parents List */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Existing Product Parents ({productParents.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {productParents.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Package className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>No product parents found. Create your first product parent above.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="text-left p-3 font-semibold">ID</th>
                        <th className="text-left p-3 font-semibold">Parent Name</th>
                        <th className="text-left p-3 font-semibold">Category</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {productParents.map((parent) => {
                        const category = productCategories.find(cat => cat.ProductCategoryID === parent.ProductCategoryID)
                        return (
                          <tr key={`${parent.ProductCategoryID}-${parent.ProductParentID}`} className="hover:bg-gray-50">
                            <td className="p-3">{parent.ProductParentID}</td>
                            <td className="p-3 font-medium">{parent.ProductParentName}</td>
                            <td className="p-3 text-gray-600">{category?.ProductCategoryName || 'Unknown'}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
