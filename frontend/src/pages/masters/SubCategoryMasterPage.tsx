import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import api from '@/lib/api'

interface Category {
  ProductCategoryID: number
  ProductCategoryName: string
  ActiveFlag: string
}

interface SubCategory {
  ProductCategoryID: number
  SubProductCategoryID: number
  SubProductCategoryName: string
  ActiveFlag: string
}

export default function SubCategoryMasterPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<SubCategory[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(0)
  const [name, setName] = useState('')
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)

  const loadCategories = async () => {
    try {
      const res = await api.get('/productCategories')
      if (res.ok) {
        const json = await res.json()
        setCategories(json.data || [])
      }
    } catch (error) {
      console.error('Error loading categories:', error)
    }
  }

  const loadSubCategories = async () => {
    try {
      const res = await api.get('/productSubCategories')
      if (res.ok) {
        const json = await res.json()
        setItems(json.data || [])
      }
    } catch (error) {
      console.error('Error loading sub-categories:', error)
    }
  }

  useEffect(() => {
    loadCategories()
    loadSubCategories()
    // Check if user is superadmin (you can implement this based on your auth context)
    const userRole = localStorage.getItem('userRole')
    setIsSuperAdmin(userRole === 'superadmin')
  }, [])

  const add = async () => {
    if (!selectedCategoryId) {
      alert('Please select a category')
      return
    }
    if (!name.trim()) {
      alert('Sub-category name is required')
      return
    }

    try {
      const res = await api.post('/productSubCategories', {
        productCategoryId: selectedCategoryId,
        subProductCategoryName: name.trim()
      })
      if (res.ok) {
        setName('')
        await loadSubCategories()
        alert('Sub-category created successfully!')
      } else {
        const errorData = await res.json()
        alert(`Failed to create sub-category: ${errorData.message || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error creating sub-category:', error)
      alert('An error occurred while creating the sub-category')
    }
  }

  const save = async (categoryId: number, subCategoryId: number) => {
    if (!editName.trim()) {
      alert('Sub-category name is required')
      return
    }

    try {
      const res = await api.put(`/productSubCategories/${categoryId}/${subCategoryId}`, {
        subProductCategoryName: editName.trim()
      })
      if (res.ok) {
        setEditingKey(null)
        await loadSubCategories()
        alert('Sub-category updated successfully!')
      } else {
        alert('Failed to update sub-category')
      }
    } catch (error) {
      console.error('Error updating sub-category:', error)
      alert('An error occurred while updating the sub-category')
    }
  }

  const remove = async (categoryId: number, subCategoryId: number, force: boolean = false) => {
    if (!confirm(`Are you sure you want to delete this sub-category?`)) return

    try {
      const endpoint = force
        ? `/productSubCategories/${categoryId}/${subCategoryId}/force`
        : `/productSubCategories/${categoryId}/${subCategoryId}`

      const res = await api.delete(endpoint)

      if (res.ok) {
        await loadSubCategories()
        alert('Sub-category deleted successfully!')
      } else {
        const errorData = await res.json()

        if (errorData.inUse && !force) {
          const forceDelete = confirm(
            `${errorData.message}\n\nDo you want to force delete this sub-category? (Only for superadmin)`
          )
          if (forceDelete && isSuperAdmin) {
            await remove(categoryId, subCategoryId, true)
          }
        } else {
          alert(`Failed to delete sub-category: ${errorData.message || 'Unknown error'}`)
        }
      }
    } catch (error) {
      console.error('Error deleting sub-category:', error)
      alert('An error occurred while deleting the sub-category')
    }
  }

  const getCategoryName = (categoryId: number) => {
    return categories.find((c) => c.ProductCategoryID === categoryId)?.ProductCategoryName || 'Unknown'
  }

  const filteredItems = items.filter((item) =>
    selectedCategoryId === 0 ? true : item.ProductCategoryID === selectedCategoryId
  )

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Sub-Category Master</h2>
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-end">
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Category *</label>
              <select
                className="w-full h-10 border border-input rounded-md bg-background px-3"
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(Number(e.target.value))}
              >
                <option value={0}>Select Category</option>
                {categories.map((cat) => (
                  <option key={cat.ProductCategoryID} value={cat.ProductCategoryID}>
                    {cat.ProductCategoryName}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Sub-Category Name *</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter sub-category name (e.g., 5kg Cylinder, 14.2kg Cylinder)"
                onKeyDown={(e) => e.key === 'Enter' && add()}
                disabled={!selectedCategoryId}
              />
            </div>
            <Button onClick={add} className="bg-green-600 hover:bg-green-700" disabled={!selectedCategoryId}>
              Add Sub-Category
            </Button>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-medium">Existing Sub-Categories ({filteredItems.length})</h3>
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium">Filter by Category:</label>
                <select
                  className="h-9 border border-input rounded-md bg-background px-3 text-sm"
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(Number(e.target.value))}
                >
                  <option value={0}>All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.ProductCategoryID} value={cat.ProductCategoryID}>
                      {cat.ProductCategoryName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <p className="text-gray-500 text-center py-4">
                No sub-categories found. Add your first sub-category above.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredItems.map((subCat) => {
                  const key = `${subCat.ProductCategoryID}-${subCat.SubProductCategoryID}`
                  return (
                    <div
                      key={key}
                      className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-md border"
                    >
                      {editingKey === key ? (
                        <>
                          <div className="flex-1">
                            <Input
                              className="h-9"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              onKeyDown={(e) =>
                                e.key === 'Enter' &&
                                save(subCat.ProductCategoryID, subCat.SubProductCategoryID)
                              }
                            />
                          </div>
                          <Button
                            size="sm"
                            onClick={() => save(subCat.ProductCategoryID, subCat.SubProductCategoryID)}
                          >
                            Save
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setEditingKey(null)}>
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded font-medium">
                                {getCategoryName(subCat.ProductCategoryID)}
                              </span>
                              <span className="text-gray-400">|</span>
                              <span className="font-medium text-gray-700 dark:text-gray-300">
                                ID: {subCat.SubProductCategoryID}
                              </span>
                              <span className="text-gray-400">|</span>
                              <span className="font-semibold">{subCat.SubProductCategoryName}</span>
                              <span
                                className={`ml-2 px-2 py-0.5 text-xs rounded ${
                                  subCat.ActiveFlag === 'Y'
                                    ? 'bg-green-100 text-green-800'
                                    : 'bg-red-100 text-red-800'
                                }`}
                              >
                                {subCat.ActiveFlag === 'Y' ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingKey(key)
                              setEditName(subCat.SubProductCategoryName)
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700"
                            onClick={() =>
                              remove(subCat.ProductCategoryID, subCat.SubProductCategoryID)
                            }
                          >
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
