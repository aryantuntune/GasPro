import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'

export default function ManufacturerMasterPage() {
  const { selectedCompany } = useCompany()
  const [items, setItems] = useState<any[]>([])

  // form state - matching legacy DB fields
  const [manufacturerName, setManufacturerName] = useState('')
  const [address1, setAddress1] = useState('')
  const [address2, setAddress2] = useState('')
  const [address3, setAddress3] = useState('')
  const [pinCode, setPinCode] = useState('')
  const [phoneNo, setPhoneNo] = useState('')
  const [faxNo, setFaxNo] = useState('')
  const [emailID, setEmailID] = useState('')
  const [activeFlag, setActiveFlag] = useState('Y')

  // editing state
  const [editingId, setEditingId] = useState('')
  const [editManufacturerName, setEditManufacturerName] = useState('')
  const [editAddress1, setEditAddress1] = useState('')
  const [editAddress2, setEditAddress2] = useState('')
  const [editAddress3, setEditAddress3] = useState('')
  const [editPinCode, setEditPinCode] = useState('')
  const [editPhoneNo, setEditPhoneNo] = useState('')
  const [editFaxNo, setEditFaxNo] = useState('')
  const [editEmailID, setEditEmailID] = useState('')
  const [editActiveFlag, setEditActiveFlag] = useState('Y')

  const load = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/manufacturers`)
    if (res.ok) {
      const json = await res.json()
      setItems(json.data || [])
    }
  }

  useEffect(() => { load() }, [selectedCompany])

  const add = async () => {
    if (!selectedCompany) return
    if (!manufacturerName) return alert('Manufacturer Name is required')

    // Filter out empty strings to avoid validation errors
    const data: any = { manufacturerName, activeFlag }
    if (address1) data.address1 = address1
    if (address2) data.address2 = address2
    if (address3) data.address3 = address3
    if (pinCode) data.pinCode = pinCode
    if (phoneNo) data.phoneNo = phoneNo
    if (faxNo) data.faxNo = faxNo
    if (emailID) data.emailID = emailID

    const res = await api.post(`/companies/${selectedCompany.id}/manufacturers`, data)
    if (res.ok) {
      // Reset form
      setManufacturerName('')
      setAddress1('')
      setAddress2('')
      setAddress3('')
      setPinCode('')
      setPhoneNo('')
      setFaxNo('')
      setEmailID('')
      setActiveFlag('Y')
      await load()
    } else {
      const txt = await res.text()
      alert(`Failed to create manufacturer: ${txt}`)
    }
  }

  const save = async (id: string) => {
    if (!selectedCompany) return

    // Filter out empty strings
    const data: any = {}
    if (editManufacturerName) data.manufacturerName = editManufacturerName
    if (editAddress1) data.address1 = editAddress1
    if (editAddress2) data.address2 = editAddress2
    if (editAddress3) data.address3 = editAddress3
    if (editPinCode) data.pinCode = editPinCode
    if (editPhoneNo) data.phoneNo = editPhoneNo
    if (editFaxNo) data.faxNo = editFaxNo
    if (editEmailID) data.emailID = editEmailID
    data.activeFlag = editActiveFlag

    const res = await api.put(`/companies/${selectedCompany.id}/manufacturers/${id}`, data)
    if (res.ok) {
      setEditingId('')
      await load()
    } else {
      const txt = await res.text()
      alert(`Failed to update manufacturer: ${txt}`)
    }
  }

  const remove = async (id: string) => {
    if (!selectedCompany) return
    if (!confirm('Delete this manufacturer?')) return
    const res = await api.delete(`/companies/${selectedCompany.id}/manufacturers/${id}`)
    if (res.ok) await load()
    else alert('Failed to delete manufacturer')
  }

  const startEdit = (m: any) => {
    setEditingId(m.id)
    setEditManufacturerName(m.manufacturerName || '')
    setEditAddress1(m.address1 || '')
    setEditAddress2(m.address2 || '')
    setEditAddress3(m.address3 || '')
    setEditPinCode(m.pinCode || '')
    setEditPhoneNo(m.phoneNo || '')
    setEditFaxNo(m.faxNo || '')
    setEditEmailID(m.emailID || '')
    setEditActiveFlag(m.activeFlag || 'Y')
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Manufacturer Master</h2>

      {/* Add Form */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <h3 className="text-lg font-medium mb-4">Add New Manufacturer</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-3">
              <label className="text-sm font-medium">Manufacturer Name *</label>
              <Input
                value={manufacturerName}
                onChange={(e) => setManufacturerName(e.target.value)}
                placeholder="Enter manufacturer name (max 50 chars)"
                maxLength={50}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Address Line 1</label>
              <Input
                value={address1}
                onChange={(e) => setAddress1(e.target.value)}
                placeholder="Address line 1 (max 50 chars)"
                maxLength={50}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Address Line 2</label>
              <Input
                value={address2}
                onChange={(e) => setAddress2(e.target.value)}
                placeholder="Address line 2 (max 50 chars)"
                maxLength={50}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Address Line 3</label>
              <Input
                value={address3}
                onChange={(e) => setAddress3(e.target.value)}
                placeholder="Address line 3 (max 50 chars)"
                maxLength={50}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Pin Code</label>
              <Input
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="Pin code (max 6 chars)"
                maxLength={6}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Phone Number</label>
              <Input
                value={phoneNo}
                onChange={(e) => setPhoneNo(e.target.value)}
                placeholder="Phone number (max 50 chars)"
                maxLength={50}
              />
            </div>

            <div>
              <label className="text-sm font-medium">FAX Number</label>
              <Input
                value={faxNo}
                onChange={(e) => setFaxNo(e.target.value)}
                placeholder="FAX number (max 50 chars)"
                maxLength={50}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Email ID</label>
              <Input
                type="email"
                value={emailID}
                onChange={(e) => setEmailID(e.target.value)}
                placeholder="Email address (max 200 chars)"
                maxLength={200}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Active Status</label>
              <select
                className="w-full h-10 px-3 border border-input rounded-md bg-background"
                value={activeFlag}
                onChange={(e) => setActiveFlag(e.target.value)}
              >
                <option value="Y">Active (Y)</option>
                <option value="N">Inactive (N)</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <Button onClick={add} className="w-full md:w-auto">Add Manufacturer</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* List */}
      <Card>
        <CardContent className="p-4">
          <h3 className="text-lg font-medium mb-4">Manufacturers List</h3>
          <div className="space-y-2">
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No manufacturers found. Add one above.</p>
            ) : (
              items.map((m: any) => (
                <div key={m.id} className="border rounded-lg p-3">
                  {editingId === m.id ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <div>
                          <label className="text-xs font-medium">Manufacturer Name *</label>
                          <Input
                            className="h-9"
                            value={editManufacturerName}
                            onChange={(e) => setEditManufacturerName(e.target.value)}
                            maxLength={50}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium">Address Line 1</label>
                          <Input
                            className="h-9"
                            value={editAddress1}
                            onChange={(e) => setEditAddress1(e.target.value)}
                            maxLength={50}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium">Address Line 2</label>
                          <Input
                            className="h-9"
                            value={editAddress2}
                            onChange={(e) => setEditAddress2(e.target.value)}
                            maxLength={50}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium">Address Line 3</label>
                          <Input
                            className="h-9"
                            value={editAddress3}
                            onChange={(e) => setEditAddress3(e.target.value)}
                            maxLength={50}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium">Pin Code</label>
                          <Input
                            className="h-9"
                            value={editPinCode}
                            onChange={(e) => setEditPinCode(e.target.value)}
                            maxLength={6}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium">Phone Number</label>
                          <Input
                            className="h-9"
                            value={editPhoneNo}
                            onChange={(e) => setEditPhoneNo(e.target.value)}
                            maxLength={50}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium">FAX Number</label>
                          <Input
                            className="h-9"
                            value={editFaxNo}
                            onChange={(e) => setEditFaxNo(e.target.value)}
                            maxLength={50}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium">Email ID</label>
                          <Input
                            type="email"
                            className="h-9"
                            value={editEmailID}
                            onChange={(e) => setEditEmailID(e.target.value)}
                            maxLength={200}
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium">Active Status</label>
                          <select
                            className="h-9 w-full border border-input rounded-md bg-background"
                            value={editActiveFlag}
                            onChange={(e) => setEditActiveFlag(e.target.value)}
                          >
                            <option value="Y">Active (Y)</option>
                            <option value="N">Inactive (N)</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => save(m.id)}>Save</Button>
                        <Button size="sm" variant="outline" onClick={() => setEditingId('')}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="font-medium">{m.manufacturerName}</div>
                        <div className="text-sm text-muted-foreground space-y-1 mt-1">
                          {m.address1 && <div>Address: {m.address1}{m.address2 ? `, ${m.address2}` : ''}{m.address3 ? `, ${m.address3}` : ''}</div>}
                          {m.pinCode && <div>Pin Code: {m.pinCode}</div>}
                          {m.phoneNo && <div>Phone: {m.phoneNo}</div>}
                          {m.faxNo && <div>FAX: {m.faxNo}</div>}
                          {m.emailID && <div>Email: {m.emailID}</div>}
                          <div>Status: {m.activeFlag === 'Y' ? 'Active' : 'Inactive'}</div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => startEdit(m)}>Edit</Button>
                        <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(m.id)}>Delete</Button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
