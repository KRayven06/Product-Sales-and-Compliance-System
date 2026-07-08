"use client"

import React, { useEffect, useState, useMemo } from 'react'
import { StatusBadge } from "@/components/Badges"
import Link from 'next/link'
import { Card, CardContent } from "@/components/ui/card"
import { Package, Plus, Search, Filter, ShieldCheck, ShieldAlert, Clock, ArrowUpDown, ChevronUp, ChevronDown, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function ProductsPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [products, setProducts] = useState<any[]>([])
  const [regions, setRegions] = useState<any[]>([])
  const [expandedProduct, setExpandedProduct] = useState<number | null>(null)
  const [complianceRecords, setComplianceRecords] = useState<any[]>([])

  const [searchTerm, setSearchTerm] = useState('')
  const [filterRegion, setFilterRegion] = useState('ALL')
  const [filterCompliance, setFilterCompliance] = useState('ALL')
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' }>({ key: 'created_at', direction: 'desc' })

  const fetchData = async () => {
    try {
      const [pRes, rRes, cRes] = await Promise.all([
        fetch('/api/products').then(r => r.json()),
        fetch('/api/regions').then(r => r.json()),
        fetch('/api/compliance').then(r => r.json())
      ])
      if (pRes.success) setProducts(pRes.data)
      if (rRes.success) setRegions(rRes.data)
      if (cRes.success) setComplianceRecords(cRes.data)
    } catch (err: any) { 
      setError(err.message || 'Failed to load products') 
    } finally { 
      setLoading(false) 
    }
  }

  useEffect(() => { fetchData() }, [])

  const getDerivedStatus = (s: string) => {
    if (!s) return 'COMPLIANT'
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
      data = data.filter(p => p.product_name.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q))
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


  const SortIcon = ({ col }: { col: string }) => {
    if (sortConfig.key !== col) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-30" />
    return sortConfig.direction === 'asc' ? <ChevronUp className="w-3 h-3 ml-1 text-primary" /> : <ChevronDown className="w-3 h-3 ml-1 text-primary" />
  }



  if (error) return (
    <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
      <ShieldAlert className="w-12 h-12 text-red-500" />
      <h2 className="text-xl font-bold">Failed to Load Products</h2>
      <p className="text-muted-foreground">{error}</p>
      <button onClick={() => fetchData()} className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-bold text-sm">Retry</button>
    </div>
  )

  return (
    <div className="container mx-auto max-w-7xl space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Package className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Product Catalog</h1>
            <p className="text-sm text-muted-foreground">Manage products and track global regulatory compliance</p>
          </div>
        </div>
        <Link href="/products/create">
          <Button className="bg-primary hover:bg-primary/90 flex items-center gap-2 shadow-sm h-11 px-6">
            <Plus className="w-4 h-4" /> Register Product
          </Button>
        </Link>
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
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('category')}>
                  <div className="flex items-center">Category <SortIcon col="category" /></div>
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
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse bg-muted/20">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div className="h-4 bg-muted rounded w-32"></div>
                      </div>
                      <div className="h-2 bg-muted rounded w-12 mt-1"></div>
                    </td>
                    <td className="px-5 py-4"><div className="h-3 bg-muted rounded w-24"></div></td>
                    <td className="px-5 py-4"><div className="h-4 bg-muted rounded w-16"></div></td>
                    <td className="px-5 py-4"><div className="h-4 bg-muted rounded w-12"></div></td>
                    <td className="px-5 py-4"><div className="h-3 bg-muted rounded w-8"></div></td>
                    <td className="px-5 py-4"><div className="h-6 bg-muted rounded w-24"></div></td>
                  </tr>
                ))
              ) : filtered.map(p => {
                const status = getDerivedStatus(p.compliance_status)
                const isViolation = status === 'NON_COMPLIANT'
                const isExpanded = expandedProduct === p.product_id
                
                return (
                  <React.Fragment key={p.product_id}>
                    <tr onClick={() => setExpandedProduct(isExpanded ? null : p.product_id)} className={`cursor-pointer transition-colors group relative ${isViolation ? 'bg-red-500/[0.03] hover:bg-red-500/[0.08]' : 'hover:bg-muted/30'}`}>
                      <td className="px-5 py-3.5 relative">
                        {isViolation && <div className="absolute inset-y-0 left-0 w-1 bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />}
                        <div className="flex items-center gap-2">
                          {isViolation && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />}
                          <div>
                            <Link href={`/products/${p.product_id}`} onClick={e => e.stopPropagation()} className="font-bold text-foreground hover:text-primary hover:underline transition-colors">{p.product_name}</Link>
                            <div className="text-[10px] text-muted-foreground font-mono">ID #{p.product_id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground text-xs">{p.category || p.description}</td>
                      <td className="px-5 py-3.5">
                        <span className="bg-muted px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-tight">{p.applicable_regions || 'Global'}</span>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-foreground">${parseFloat(p.price).toFixed(2)}</td>
                      <td className="px-5 py-3.5 text-muted-foreground font-mono text-xs">{p.times_sold || 0}×</td>
                      <td className="px-5 py-3.5"><StatusBadge status={p.compliance_status} /></td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-muted/10 border-b border-border">
                        <td colSpan={6} className="px-5 py-6">
                          <div className="bg-background rounded-lg border border-border p-5 shadow-sm max-w-4xl mx-auto">
                            <div className="mb-4 pb-4 border-b border-border/50">
                              <h3 className="font-bold text-lg text-foreground flex items-center gap-2">Product: {p.product_name}</h3>
                              <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                                Status: <StatusBadge status={p.compliance_status} />
                              </div>
                            </div>
                            
                            {isViolation && (
                              <div>
                                <h4 className="font-bold text-sm tracking-wider text-red-500 mb-4 flex items-center gap-2">
                                  Violations:
                                </h4>
                                <div className="space-y-4">
                                  {complianceRecords.filter(c => c.product_id === p.product_id && c.status === 'NON_COMPLIANT').map((c, idx) => (
                                    <div key={idx} className="bg-red-500/5 border border-red-500/20 rounded-md p-4">
                                      <div className="font-bold text-red-600 text-[15px]">{idx + 1}. {c.regulation_name}</div>
                                      <div className="text-sm mt-3 text-foreground space-y-3">
                                        <div className="p-2 bg-background border border-border rounded">
                                          <span className="font-bold text-muted-foreground uppercase text-[10px] tracking-wider">Explanation:</span>
                                          <p className="mt-0.5 text-sm">{c.judge_verdict || c.description}</p>
                                        </div>
                                        <div className="p-2 bg-background border border-border rounded">
                                          <span className="font-bold text-muted-foreground uppercase text-[10px] tracking-wider">Trigger Condition:</span>
                                          <p className="mt-0.5 font-mono text-xs text-red-500/80">{c.rule_violated}</p>
                                        </div>
                                        {c.engineering_fix && (
                                          <div className="p-2 bg-emerald-500/5 border border-emerald-500/20 rounded">
                                            <span className="font-bold text-emerald-700 uppercase text-[10px] tracking-wider">Required Engineering Fix:</span>
                                            <p className="mt-0.5 text-emerald-800 text-sm font-medium">{c.engineering_fix}</p>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            {!isViolation && (
                              <div className="flex items-center gap-2 text-emerald-600 font-semibold text-sm">
                                <ShieldCheck className="w-5 h-5" /> This product meets all evaluated compliance regulations.
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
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
    </div>
  )
}
