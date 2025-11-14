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

export default function CategoryMasterPage() {
  const [items, setItems] = useState<Category[]>([])
  const [name, setName] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)

  const load = async () => {
    try {
      const res = await api.get('/productCategories')
      if (res.ok) {
        const json = await res.json()
        setItems(json.data || [])
      }
    } catch (error) {
      console.error('Error loading categories:', error)
    }
  }

  useEffect(() => {
    load()
    // Check if user is superadmin (you can implement this based on your auth context)
    const userRole = localStorage.getItem('userRole')
    setIsSuperAdmin(userRole === 'superadmin')
  }, [])

  const add = async () => {
    if (!name.trim()) {
      alert('Category name is required')
      return
    }

    try {
      const res = await api.post('/productCategories', {
        productCategoryName: name.trim()
      })
      if (res.ok) {
        setName('')
        await load()
        alert('Category created successfully!')
      } else {
        const errorData = await res.json()
        alert(`Failed to create category: ${errorData.message || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error creating category:', error)
      alert('An error occurred while creating the category')
    }
  }

  const save = async (id: number) => {
    if (!editName.trim()) {
      alert('Category name is required')
      return
    }

    try {
      const res = await api.put(`/productCategories/${id}`, {
        productCategoryName: editName.trim()
      })
      if (res.ok) {
        setEditingId(null)
        await load()
        alert('Category updated successfully!')
      } else {
        alert('Failed to update category')
      }
    } catch (error) {
      console.error('Error updating category:', error)
      alert('An error occurred while updating the category')
    }
  }

  const remove = async (id: number, force: boolean = false) => {
    if (!confirm(`Are you sure you want to delete this category?`)) return

    try {
      const endpoint = force
        ? `/productCategories/${id}/force`
        : `/productCategories/${id}`

      const res = await api.delete(endpoint)

      if (res.ok) {
        await load()
        alert('Category deleted successfully!')
      } else {
        const errorData = await res.json()

        if (errorData.inUse && !force) {
          const forceDelete = confirm(
            `${errorData.message}\n\nDo you want to force delete this category? (Only for superadmin)`
          )
          if (forceDelete && isSuperAdmin) {
            await remove(id, true)
          }
        } else {
          alert(`Failed to delete category: ${errorData.message || 'Unknown error'}`)
        }
      }
    } catch (error) {
      console.error('Error deleting category:', error)
      alert('An error occurred while deleting the category')
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Category Master</h2>
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
            <div className="md:col-span-3">
              <label className="text-sm font-medium">Category Name *</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter category name (e.g., Cylinders, ARB, Regulators)"
                onKeyDown={(e) => e.key === 'Enter' && add()}
              />
            </div>
            <Button onClick={add} className="bg-green-600 hover:bg-green-700">
              Add Category
            </Button>
          </div>

          <div className="mt-6">
            <h3 className="text-lg font-medium mb-3">Existing Categories ({items.length})</h3>
            {items.length === 0 ? (
              <p className="text-gray-500 text-center py-4">
                No categories found. Add your first category above.
              </p>
            ) : (
              <div className="space-y-2">
                {items.map((category) => (
                  <div
                    key={category.ProductCategoryID}
                    className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-md border"
                  >
                    {editingId === category.ProductCategoryID ? (
                      <>
                        <div className="flex-1">
                          <Input
                            className="h-9"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && save(category.ProductCategoryID)}
                          />
                        </div>
                        <Button size="sm" onClick={() => save(category.ProductCategoryID)}>
                          Save
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-700 dark:text-gray-300">
                              ID: {category.ProductCategoryID}
                            </span>
                            <span className="text-gray-400">|</span>
                            <span className="font-semibold">{category.ProductCategoryName}</span>
                            <span
                              className={`ml-2 px-2 py-0.5 text-xs rounded ${
                                category.ActiveFlag === 'Y'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {category.ActiveFlag === 'Y' ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingId(category.ProductCategoryID)
                            setEditName(category.ProductCategoryName)
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => remove(category.ProductCategoryID)}
                        >
                          Delete
                        </Button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
