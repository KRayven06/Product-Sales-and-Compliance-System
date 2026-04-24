"use client"

import React, { useEffect, useState, useMemo } from 'react'
import { Card, CardContent } from "@/components/ui/card"
import { Package, Plus, Loader2, CheckCircle2, XCircle, Search, Filter, X, ShieldCheck, ShieldAlert, Clock, DollarSign, ArrowUpDown, ChevronUp, ChevronDown, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/toast"

export default function ProductsPage() {
  const { success: toastSuccess, error: toastError } = useToast()
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState<any[]>([])
  const [regions, setRegions] = useState<any[]>([])

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [price, setPrice] = useState('99.99')
  const [regionId, setRegionId] = useState('')

  const [hasExpiryDate, setHasExpiryDate] = useState(false)
  const [hasUserConsent, setHasUserConsent] = useState(false)
  const [storesPersonalData, setStoresPersonalData] = useState(false)
  const [hasReturnPolicy, setHasReturnPolicy] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const [searchTerm, setSearchTerm] = useState('')
  const [filterRegion, setFilterRegion] = useState('ALL')
  const [filterCompliance, setFilterCompliance] = useState('ALL')
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' }>({ key: 'created_at', direction: 'desc' })

  const fetchData = async () => {
    try {
      const [pRes, rRes] = await Promise.all([
        fetch('/api/products').then(r => r.json()),
        fetch('/api/regions').then(r => r.json())
      ])
      if (pRes.success) setProducts(pRes.data)
      if (rRes.success) {
        setRegions(rRes.data)
        if (rRes.data.length > 0 && !regionId) setRegionId(rRes.data[0].region_id.toString())
      }
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchData() }, [])

  const getDerivedStatus = (s: string) => {
    if (!s) return 'UNKNOWN'
    if (s.includes('NON_COMPLIANT')) return 'NON_COMPLIANT'
    if (s.includes('PENDING')) return 'PENDING'
    return 'COMPLIANT'
  }

  const handleSort = (key: string) => {
    setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }))
  }

  const filtered = useMemo(() => {
    let data = [...products]
    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      data = data.filter(p => p.product_name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q))
    }
    if (filterRegion !== 'ALL') data = data.filter(p => p.applicable_regions?.includes(filterRegion))
    if (filterCompliance !== 'ALL') data = data.filter(p => getDerivedStatus(p.compliance_status) === filterCompliance)

    data.sort((a, b) => {
      let av = a[sortConfig.key], bv = b[sortConfig.key]
      if (sortConfig.key === 'price') { av = parseFloat(av); bv = parseFloat(bv) }
      else if (sortConfig.key === 'created_at') { av = new Date(av).getTime(); bv = new Date(bv).getTime() }
      else { av = String(av || '').toLowerCase(); bv = String(bv || '').toLowerCase() }
      if (av < bv) return sortConfig.direction === 'asc' ? -1 : 1
      if (av > bv) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return data
  }, [products, searchTerm, filterRegion, filterCompliance, sortConfig])

  // Stats
  const compliantCount = products.filter(p => getDerivedStatus(p.compliance_status) === 'COMPLIANT').length
  const nonCompliantCount = products.filter(p => getDerivedStatus(p.compliance_status) === 'NON_COMPLIANT').length

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !category) return
    setIsSubmitting(true); setSuccessMsg(''); setErrorMsg('')
    try {
      const res = await fetch('/api/product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: name, description: category, price: parseFloat(price) || 99.99,
          regionId: regionId ? parseInt(regionId) : undefined,
          hasExpiryDate, hasUserConsent, storesPersonalData, hasReturnPolicy
        })
      })
      const data = await res.json()
      if (data.success) {
        setSuccessMsg(`Product "${name}" created successfully!`)
        toastSuccess('Product Created', `"${name}" has been added and compliance evaluated.`)
        setName(''); setCategory(''); setPrice('99.99')
        setHasExpiryDate(false); setHasUserConsent(false); setStoresPersonalData(false); setHasReturnPolicy(false)
        await fetchData()
        setTimeout(() => { setSuccessMsg(''); setIsModalOpen(false) }, 1500)
      } else {
        setErrorMsg(data.error || 'Failed to insert product.')
        toastError('Creation Failed', data.error || 'Check compliance constraints.')
      }
    } catch (err: any) { setErrorMsg(err.message || 'Network error.') }
    finally { setIsSubmitting(false) }
  }

  const StatusBadge = ({ status }: { status: string }) => {
    const s = getDerivedStatus(status)
    if (s === 'NON_COMPLIANT') return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-500/10 text-red-500 border border-red-500/20 rounded-full text-[10px] uppercase font-bold tracking-wider">
        <ShieldAlert className="w-3 h-3" /> Non-Compliant
      </div>
    )
    if (s === 'PENDING') return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-full text-[10px] uppercase font-bold tracking-wider">
        <Clock className="w-3 h-3" /> Pending
      </div>
    )
    if (s === 'COMPLIANT') return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-full text-[10px] uppercase font-bold tracking-wider">
        <ShieldCheck className="w-3 h-3" /> Compliant
      </div>
    )
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-500/10 text-slate-500 border border-slate-500/20 rounded-full text-[10px] uppercase font-bold tracking-wider">
        Unknown
      </div>
    )
  }

  const SortIcon = ({ col }: { col: string }) => {
    if (sortConfig.key !== col) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-30" />
    return sortConfig.direction === 'asc' ? <ChevronUp className="w-3 h-3 ml-1 text-primary" /> : <ChevronDown className="w-3 h-3 ml-1 text-primary" />
  }

  const ToggleSwitch = ({ id, label, checked, onChange }: { id: string, label: string, checked: boolean, onChange: (v: boolean) => void }) => (
    <div className="flex items-center justify-between p-3.5 rounded-lg border bg-muted/10 hover:bg-muted/20 transition-colors">
      <Label htmlFor={id} className="text-sm font-medium cursor-pointer">{label}</Label>
      <label className="relative inline-flex items-center cursor-pointer">
        <input type="checkbox" id={id} className="sr-only peer" checked={checked} onChange={e => onChange(e.target.checked)} />
        <div className="w-10 h-[22px] bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/50 rounded-full peer peer-checked:after:translate-x-[18px] peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary shadow-inner" />
      </label>
    </div>
  )

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-10 h-10 text-primary animate-spin" /></div>

  return (
    <div className="container mx-auto max-w-7xl space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Package className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Product Catalog</h1>
            <p className="text-sm text-muted-foreground">Manage products with DBMS-enforced compliance evaluation</p>
          </div>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="bg-primary hover:bg-primary/90 flex items-center gap-2 shadow-sm h-11 px-6">
          <Plus className="w-4 h-4" /> Add Product
        </Button>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-card shadow-sm border-border overflow-hidden">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0"><Package className="w-5 h-5 text-blue-500" /></div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total</p>
              <p className="text-xl font-black">{products.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card shadow-sm border-border overflow-hidden">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0"><ShieldCheck className="w-5 h-5 text-emerald-500" /></div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Compliant</p>
              <p className="text-xl font-black text-emerald-500">{compliantCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card shadow-sm border-border overflow-hidden">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0"><ShieldAlert className="w-5 h-5 text-red-500" /></div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Violations</p>
              <p className="text-xl font-black text-red-500">{nonCompliantCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card shadow-sm border-border overflow-hidden">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center shrink-0"><Tag className="w-5 h-5 text-purple-500" /></div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Regions</p>
              <p className="text-xl font-black text-purple-600">{regions.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* TABLE */}
      <Card className="bg-card shadow-sm border-border overflow-hidden">
        <div className="p-4 border-b bg-muted/20 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search by name or category..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 bg-background shadow-sm h-9 text-sm" />
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Filter className="w-3.5 h-3.5" />
              <select value={filterRegion} onChange={e => setFilterRegion(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2 text-xs shadow-sm outline-none focus:ring-1 focus:ring-primary">
                <option value="ALL">All Regions</option>
                {regions.map(r => <option key={r.region_id} value={r.region_name}>{r.region_name}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="w-3.5 h-3.5" />
              <select value={filterCompliance} onChange={e => setFilterCompliance(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2 text-xs shadow-sm outline-none focus:ring-1 focus:ring-primary">
                <option value="ALL">All Status</option>
                <option value="COMPLIANT">Compliant</option>
                <option value="PENDING">Pending</option>
                <option value="NON_COMPLIANT">Non-Compliant</option>
              </select>
            </div>
            <span className="text-[10px] text-muted-foreground bg-muted px-2 py-1 rounded font-semibold">{filtered.length} products</span>
          </div>
        </div>

        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/40 text-muted-foreground text-[10px] uppercase tracking-widest font-bold border-b">
              <tr>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('product_name')}>
                  <div className="flex items-center">Product <SortIcon col="product_name" /></div>
                </th>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('description')}>
                  <div className="flex items-center">Category <SortIcon col="description" /></div>
                </th>
                <th className="px-5 py-3.5">Region</th>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('price')}>
                  <div className="flex items-center">Price <SortIcon col="price" /></div>
                </th>
                <th className="px-5 py-3.5">Sold</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-background">
              {filtered.map(p => {
                const status = getDerivedStatus(p.compliance_status)
                const isViolation = status === 'NON_COMPLIANT'
                return (
                  <tr key={p.product_id} className={`transition-colors group relative ${isViolation ? 'bg-red-500/[0.03] hover:bg-red-500/[0.08]' : 'hover:bg-muted/30'}`}>
                    <td className="px-5 py-3.5 relative">
                      {isViolation && <div className="absolute inset-y-0 left-0 w-1 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />}
                      <div className="flex items-center gap-2">

                        {isViolation && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />}
                        <div>
                          <div className="font-bold text-foreground group-hover:text-primary transition-colors">{p.product_name}</div>
                          <div className="text-[10px] text-muted-foreground font-mono">ID #{p.product_id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground text-xs">{p.description}</td>
                    <td className="px-5 py-3.5">
                      <span className="bg-muted px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-tight">{p.applicable_regions || 'Global'}</span>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-foreground">${parseFloat(p.price).toFixed(2)}</td>
                    <td className="px-5 py-3.5 text-muted-foreground font-mono text-xs">{p.times_sold || 0}×</td>
                    <td className="px-5 py-3.5"><StatusBadge status={p.compliance_status} /></td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="text-center py-16 text-muted-foreground">
                  <Package className="w-10 h-10 mx-auto mb-3 text-muted-foreground/30" />
                  <p className="font-semibold">No products match your criteria.</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* ADD PRODUCT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}>
          <div className="bg-card w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-5 border-b flex items-center justify-between bg-muted/10">
              <div>
                <h2 className="text-lg font-bold">Add New Product</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Compliance is auto-evaluated by database triggers</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Product Name</Label>
                  <Input id="name" placeholder="e.g. Quantum Processor" value={name} onChange={e => setName(e.target.value)} required className="shadow-sm h-10" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="category" className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Category</Label>
                  <Input id="category" placeholder="e.g. Hardware" value={category} onChange={e => setCategory(e.target.value)} required className="shadow-sm h-10" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="price" className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Price ($)</Label>
                  <Input id="price" type="number" min="0" step="0.01" value={price} onChange={e => setPrice(e.target.value)} required className="shadow-sm h-10" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="region" className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Target Region</Label>
                  <select id="region" value={regionId} onChange={e => setRegionId(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:ring-1 focus:ring-primary">
                    {regions.map(r => <option key={r.region_id} value={r.region_id}>{r.region_name}</option>)}
                  </select>
                </div>
              </div>

              <div className="pt-3 space-y-3 border-t">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Compliance Attributes</Label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <ToggleSwitch id="expiry" label="Has Expiry Date" checked={hasExpiryDate} onChange={setHasExpiryDate} />
                  <ToggleSwitch id="consent" label="User Consent" checked={hasUserConsent} onChange={setHasUserConsent} />
                  <ToggleSwitch id="data" label="Stores Personal Data" checked={storesPersonalData} onChange={setStoresPersonalData} />
                  <ToggleSwitch id="return" label="Has Return Policy" checked={hasReturnPolicy} onChange={setHasReturnPolicy} />
                </div>
                <p className="text-[10px] text-muted-foreground text-center italic">These flags are evaluated by the DBMS trigger engine upon insertion.</p>
              </div>

              {successMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-2 text-emerald-700 text-sm">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /><p className="font-medium">{successMsg}</p>
                </div>
              )}
              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-red-700 text-sm">
                  <XCircle className="w-4 h-4 mt-0.5 shrink-0" /><p className="font-medium">{errorMsg}</p>
                </div>
              )}

              <Button type="submit" disabled={isSubmitting} className="w-full h-11">
                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                {isSubmitting ? 'Creating...' : 'Create Product'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
