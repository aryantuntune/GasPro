import { useEffect, useMemo, useState } from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { useCompany } from '@/contexts/CompanyContext'
import api from '@/lib/api'
import LedgerForm from '@/components/LedgerForm'

interface GroupNode {
  id: string
  groupName: string
  parentId?: string | null
  nature: string
  openingBal?: number
  closingBal?: number
  children?: GroupNode[]
}

export default function AccountMasterPage() {
  const { selectedCompany } = useCompany()
  const [tab, setTab] = useState<'groups' | 'ledgers'>('groups')

  // Groups state
  const [groups, setGroups] = useState<any[]>([])
  const [groupName, setGroupName] = useState('')
  const [groupNature, setGroupNature] = useState<'Asset' | 'Liability' | 'Income' | 'Expense'>('Asset')
  const [groupParentId, setGroupParentId] = useState<string>('')
  const [editingGroupId, setEditingGroupId] = useState<string>('')
  const [editingGroupName, setEditingGroupName] = useState('')
  const [editingGroupNature, setEditingGroupNature] = useState<'Asset' | 'Liability' | 'Income' | 'Expense'>('Asset')
  const [editingGroupParentId, setEditingGroupParentId] = useState<string>('')

  // Ledgers state
  const [ledgers, setLedgers] = useState<any[]>([])
  const [ledgerName, setLedgerName] = useState('')
  const [ledgerGroupId, setLedgerGroupId] = useState('')
  const [ledgerOpeningBal, setLedgerOpeningBal] = useState<number>(0)
  const [ledgerIsDr, setLedgerIsDr] = useState<boolean>(true)
  const [ledgerTallyCode, setLedgerTallyCode] = useState<string>('')
  const [ledgerGSTTax, setLedgerGSTTax] = useState<number | undefined>()
  const [ledgerHSNSAC, setLedgerHSNSAC] = useState<string>('')
  const [ledgerTaxType, setLedgerTaxType] = useState<string>('')

  // Account Type
  const [accountType, setAccountType] = useState<'Personal' | 'Company'>('Personal')

  // Bank Details
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [ifscCode, setIfscCode] = useState('')
  const [branchName, setBranchName] = useState('')

  // Personal Details
  const [firstName, setFirstName] = useState('')
  const [middleName, setMiddleName] = useState('')
  const [lastName, setLastName] = useState('')
  const [dob, setDob] = useState('')
  const [pan, setPan] = useState('')
  const [aadhar, setAadhar] = useState('')

  // Company Details
  const [companyName, setCompanyName] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [gstNumber, setGstNumber] = useState('')
  const [companyPan, setCompanyPan] = useState('')
  const [licenseNo, setLicenseNo] = useState('')

  // Address Details
  const [address1, setAddress1] = useState('')
  const [address2, setAddress2] = useState('')
  const [city, setCity] = useState('')
  const [district, setDistrict] = useState('')
  const [state, setState] = useState('')
  const [pin, setPin] = useState('')
  const [country, setCountry] = useState('India')

  // Contact Details
  const [mobile1, setMobile1] = useState('')
  const [mobile2, setMobile2] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')

  // Business Terms
  const [creditDays, setCreditDays] = useState<number>(0)
  const [creditLimit, setCreditLimit] = useState<number>(0)
  const [discountPercent, setDiscountPercent] = useState<number>(0)

  const [editingLedgerId, setEditingLedgerId] = useState<string>('')
  const [editingLedgerName, setEditingLedgerName] = useState('')
  const [editingLedgerGroupId, setEditingLedgerGroupId] = useState('')

  const loadGroups = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/groups`)
    if (res.ok) {
      const json = await res.json()
      setGroups(json.data || [])
      if (!ledgerGroupId && (json.data?.length ?? 0) > 0) setLedgerGroupId(json.data[0].id)
    }
  }

  const loadLedgers = async () => {
    if (!selectedCompany) return
    const res = await api.get(`/companies/${selectedCompany.id}/ledgers`)
    if (res.ok) {
      const json = await res.json()
      setLedgers(json.data || [])
    }
  }

  useEffect(() => {
    if (!selectedCompany) return
    loadGroups()
    loadLedgers()
  }, [selectedCompany])

  const addGroup = async () => {
    if (!selectedCompany || !groupName) return
    const payload: any = {
      groupName,
      nature: groupNature
    }
    if (groupParentId) payload.parentId = groupParentId
    const res = await api.post(`/companies/${selectedCompany.id}/groups`, payload)
    if (res.ok) {
      setGroupName('')
      setGroupNature('Asset')
      setGroupParentId('')
      await loadGroups()
    } else {
      const json = await res.json()
      alert(json.error?.message || 'Failed to create group')
    }
  }

  const updateGroup = async (id: string) => {
    if (!selectedCompany || !editingGroupName) return
    const payload: any = { groupName: editingGroupName }
    if (editingGroupParentId) payload.parentId = editingGroupParentId
    const res = await api.put(`/companies/${selectedCompany.id}/groups/${id}`, payload)
    if (res.ok) {
      setEditingGroupId('')
      setEditingGroupName('')
      setEditingGroupNature('Asset')
      setEditingGroupParentId('')
      await loadGroups()
    } else {
      const json = await res.json()
      alert(json.error?.message || 'Failed to update group')
    }
  }

  const deleteGroup = async (id: string) => {
    if (!selectedCompany) return
    if (!confirm('Delete this group?')) return
    const res = await api.delete(`/companies/${selectedCompany.id}/groups/${id}`)
    if (res.ok) {
      await loadGroups()
    } else {
      alert('Failed to delete group (may have children or ledgers)')
    }
  }

  const clearLedgerForm = () => {
    setLedgerName('')
    setLedgerGroupId('')
    setLedgerOpeningBal(0)
    setLedgerIsDr(true)
    setLedgerTallyCode('')
    setLedgerGSTTax(undefined)
    setLedgerHSNSAC('')
    setLedgerTaxType('')
    setAccountType('Personal')
    setBankName('')
    setAccountNumber('')
    setIfscCode('')
    setBranchName('')
    setFirstName('')
    setMiddleName('')
    setLastName('')
    setDob('')
    setPan('')
    setAadhar('')
    setCompanyName('')
    setContactPerson('')
    setGstNumber('')
    setCompanyPan('')
    setLicenseNo('')
    setAddress1('')
    setAddress2('')
    setCity('')
    setDistrict('')
    setState('')
    setPin('')
    setCountry('India')
    setMobile1('')
    setMobile2('')
    setPhone('')
    setEmail('')
    setCreditDays(0)
    setCreditLimit(0)
    setDiscountPercent(0)
  }

  const addLedger = async (payload: any) => {
    if (!selectedCompany) {
      alert('Please select a company first')
      return
    }

    const res = await api.post(`/companies/${selectedCompany.id}/ledgers`, payload)
    if (res.ok) {
      await loadLedgers()
      alert('Ledger created successfully!')
    } else {
      const json = await res.json()
      alert(json.error?.message || 'Failed to create ledger')
    }
  }

  const updateLedger = async (id: string) => {
    if (!selectedCompany || !editingLedgerName || !editingLedgerGroupId) return
    const res = await api.put(`/companies/${selectedCompany.id}/ledgers/${id}`, { ledgerName: editingLedgerName, groupId: editingLedgerGroupId })
    if (res.ok) {
      setEditingLedgerId('')
      setEditingLedgerName('')
      setEditingLedgerGroupId('')
      await loadLedgers()
    } else {
      alert('Failed to update ledger')
    }
  }

  const deleteLedger = async (id: string) => {
    if (!selectedCompany) return
    if (!confirm('Delete this ledger?')) return
    try {
      const res = await api.delete(`/companies/${selectedCompany.id}/ledgers/${id}`)
      if (res.ok) {
        await loadLedgers()
        alert('Ledger deleted successfully')
      } else {
        const json = await res.json()
        alert(json.error?.message || 'Failed to delete ledger')
      }
    } catch (err) {
      console.error('Delete ledger error:', err)
      alert('Error deleting ledger. Please try again.')
    }
  }

  const groupTree = useMemo<GroupNode[]>(() => {
    const byId: Record<string, GroupNode> = {}
    const roots: GroupNode[] = []
    for (const g of groups) {
      byId[g.id] = { id: g.id, groupName: g.groupName, parentId: g.parentId, nature: g.nature, children: [] }
    }
    for (const g of Object.values(byId)) {
      if (g.parentId && byId[g.parentId]) byId[g.parentId].children!.push(g)
      else roots.push(g)
    }
    return roots
  }, [groups])

  const renderGroup = (node: GroupNode, depth = 0) => (
    <li key={node.id} className="py-1">
      <div className="flex items-center gap-2">
        <span className="text-sm flex-1" style={{ paddingLeft: depth * 12 }}>
          {node.groupName} ({node.nature})
          {node.closingBal !== undefined && node.closingBal !== 0 && (
            <span className="ml-2 text-xs text-muted-foreground">
              Bal: ₹{node.closingBal.toFixed(2)}
            </span>
          )}
        </span>
        {editingGroupId === node.id ? (
          <>
            <Input className="h-8 w-48" value={editingGroupName} onChange={(e) => setEditingGroupName(e.target.value)} />
            <Button size="sm" onClick={() => updateGroup(node.id)}>Save</Button>
            <Button size="sm" variant="outline" onClick={() => { setEditingGroupId(''); setEditingGroupName('') }}>Cancel</Button>
          </>
        ) : (
          <>
            <Button size="sm" variant="outline" onClick={() => { setEditingGroupId(node.id); setEditingGroupName(node.groupName) }}>Edit</Button>
            <Button size="sm" variant="outline" className="text-red-600" onClick={() => deleteGroup(node.id)}>Delete</Button>
          </>
        )}
      </div>
      {node.children && node.children.length > 0 && (
        <ul className="ml-2 border-l pl-2">
          {node.children.map(child => renderGroup(child, depth + 1))}
        </ul>
      )}
    </li>
  )

  return (
    <div>
      <h2 className="text-xl font-semibold mb-4">Account Master</h2>
      <Tabs value={tab} onValueChange={(v: string) => setTab(v as any)}>
        <TabsList>
          <TabsTrigger value="groups">Groups</TabsTrigger>
          <TabsTrigger value="ledgers">Ledgers</TabsTrigger>
        </TabsList>
        <TabsContent value="groups">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="space-y-3">
                <h3 className="font-semibold text-sm">Create Account Group</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="text-sm font-medium">Group Name *</label>
                    <Input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="e.g., Current Assets" />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Nature *</label>
                    <select className="w-full h-10 border border-input rounded-md bg-background px-3" value={groupNature} onChange={(e) => setGroupNature(e.target.value as any)}>
                      <option value="Asset">Asset</option>
                      <option value="Liability">Liability</option>
                      <option value="Income">Income</option>
                      <option value="Expense">Expense</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Parent Group</label>
                    <select className="w-full h-10 border border-input rounded-md bg-background px-3" value={groupParentId} onChange={(e) => setGroupParentId(e.target.value)}>
                      <option value="">Primary Groups (Asset/Liability/Income/Expense)</option>
                      {groups.filter(g => g.nature === groupNature).map(g => (
                        <option key={g.id} value={g.id}>{g.groupName}</option>
                      ))}
                    </select>
                  </div>
                  <Button onClick={addGroup} className="w-full">Add Group</Button>
                </div>
              </div>

              <div className="border rounded-md">
                <h3 className="font-semibold text-sm p-3 bg-muted">All Account Groups</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b bg-muted/50">
                      <tr>
                        <th className="text-left p-2 font-medium">Sr.</th>
                        <th className="text-left p-2 font-medium">Group Name</th>
                        <th className="text-left p-2 font-medium">Nature</th>
                        <th className="text-left p-2 font-medium">Parent Group</th>
                        <th className="text-right p-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groups.map((g, idx) => (
                        <tr key={g.id} className="border-b hover:bg-muted/30">
                          <td className="p-2">{g.srNo || idx + 1}</td>
                          <td className="p-2 font-medium">{g.groupName}</td>
                          <td className="p-2">{g.nature}</td>
                          <td className="p-2 text-muted-foreground">
                            {g.parentId ? groups.find(pg => pg.id === g.parentId)?.groupName || '-' : 'Root'}
                          </td>
                          <td className="p-2 text-right">
                            {editingGroupId === g.id ? (
                              <div className="flex gap-1 justify-end">
                                <Input className="h-8 w-32 text-xs" value={editingGroupName} onChange={(e) => setEditingGroupName(e.target.value)} />
                                <Button size="sm" onClick={() => updateGroup(g.id)}>Save</Button>
                                <Button size="sm" variant="outline" onClick={() => { setEditingGroupId(''); setEditingGroupName('') }}>Cancel</Button>
                              </div>
                            ) : (
                              <div className="flex gap-1 justify-end">
                                <Button size="sm" variant="outline" onClick={() => {
                                  setEditingGroupId(g.id);
                                  setEditingGroupName(g.groupName);
                                  setEditingGroupNature(g.nature);
                                  setEditingGroupParentId(g.parentId || '');
                                }}>Edit</Button>
                                <Button size="sm" variant="outline" className="text-red-600" onClick={() => deleteGroup(g.id)}>Delete</Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="ledgers">
          <Card>
            <CardContent className="p-4 space-y-4">
              <LedgerForm groups={groups} onSubmit={addLedger} isLoading={false} />

              <div className="border rounded-md mt-6">
                <h3 className="font-semibold text-sm p-3 bg-muted">All Ledgers</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b bg-muted/50">
                      <tr>
                        <th className="text-left p-2 font-medium">Ledger Name</th>
                        <th className="text-left p-2 font-medium">Group</th>
                        <th className="text-left p-2 font-medium">Opening Balance</th>
                        <th className="text-left p-2 font-medium">Current Balance</th>
                        <th className="text-right p-2 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ledgers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-2 text-center text-muted-foreground">No ledgers created yet</td>
                        </tr>
                      ) : (
                        ledgers.map(l => {
                          const ledgerGroup = groups.find(g => g.id === l.groupId)
                          return (
                            <tr key={l.id} className="border-b hover:bg-muted/30">
                              <td className="p-2 font-medium">{l.ledgerName}</td>
                              <td className="p-2">{ledgerGroup?.groupName || '-'}</td>
                              <td className="p-2">
                                {l.isDr ? '₹' : ''}{Math.abs(l.currentBalance || 0).toFixed(2)} {l.isDr ? 'Dr' : 'Cr'}
                              </td>
                              <td className="p-2">
                                {l.currentBalance !== undefined && l.currentBalance !== 0 ? (
                                  <span className="font-medium">₹{Math.abs(l.currentBalance).toFixed(2)} {l.isDr ? 'Dr' : 'Cr'}</span>
                                ) : (
                                  <span className="text-muted-foreground">-</span>
                                )}
                              </td>
                              <td className="p-2 text-right">
                                {editingLedgerId === l.id ? (
                                  <div className="flex gap-1 justify-end">
                                    <Input className="h-8 w-32 text-xs" value={editingLedgerName} onChange={(e) => setEditingLedgerName(e.target.value)} />
                                    <select className="h-8 w-40 border border-input rounded-md bg-background text-xs" value={editingLedgerGroupId} onChange={(e) => setEditingLedgerGroupId(e.target.value)}>
                                      <option value="">Select Group</option>
                                      {groups.map(g => (
                                        <option key={g.id} value={g.id}>{g.groupName}</option>
                                      ))}
                                    </select>
                                    <Button size="sm" onClick={() => updateLedger(l.id)}>Save</Button>
                                    <Button size="sm" variant="outline" onClick={() => { setEditingLedgerId(''); setEditingLedgerName(''); setEditingLedgerGroupId('') }}>Cancel</Button>
                                  </div>
                                ) : (
                                  <div className="flex gap-1 justify-end">
                                    <Button size="sm" variant="outline" onClick={() => { setEditingLedgerId(l.id); setEditingLedgerName(l.ledgerName); setEditingLedgerGroupId(l.groupId) }}>Edit</Button>
                                    <Button size="sm" variant="outline" className="text-red-600" onClick={() => deleteLedger(l.id)}>Delete</Button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
