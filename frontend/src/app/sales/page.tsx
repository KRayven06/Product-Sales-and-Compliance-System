"use client"

import React, { useEffect, useState, useMemo } from 'react'
import { Card, CardContent } from "@/components/ui/card"
import { ShoppingCart, Plus, Search, ArrowUpDown, ChevronDown, ChevronUp, Filter, DollarSign, TrendingUp, Hash } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from 'next/link'
import { SaleStatusBadge } from '@/components/Badges'

export default function SalesHistoryPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sales, setSales] = useState<any[]>([])
  const [regions, setRegions] = useState<any[]>([])

  const [searchTerm, setSearchTerm] = useState('')
  const [filterRegion, setFilterRegion] = useState('ALL')
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' }>({ key: 'sale_date', direction: 'desc' })

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [salesRes, regionsRes] = await Promise.all([
        fetch('/api/sales').then(r => r.json()),
        fetch('/api/regions').then(r => r.json())
      ])
      if (salesRes.success) setSales(salesRes.data)
      if (regionsRes.success) setRegions(regionsRes.data)
    } catch (err: any) {
      setError(err.message || 'Failed to load sales data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleSort = (key: string) => {
    setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }))
  }

  const filtered = useMemo(() => {
    let data = [...sales]
    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      data = data.filter(s =>
        s.sale_id.toString().includes(q) ||
        (s.products_sold && s.products_sold.toLowerCase().includes(q)) ||
        (s.buyer_name && s.buyer_name.toLowerCase().includes(q))
      )
    }
    if (filterRegion !== 'ALL') data = data.filter(s => s.sale_region === filterRegion)

    data.sort((a, b) => {
      let av = a[sortConfig.key], bv = b[sortConfig.key]
      if (sortConfig.key === 'total_amount') { av = parseFloat(av); bv = parseFloat(bv) }
      else if (sortConfig.key === 'sale_date') { av = new Date(av).getTime(); bv = new Date(bv).getTime() }
      if (av < bv) return sortConfig.direction === 'asc' ? -1 : 1
      if (av > bv) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return data
  }, [sales, searchTerm, filterRegion, sortConfig])

  // Stats
  const totalRevenue = sales.reduce((sum, s) => sum + parseFloat(s.total_amount || 0), 0)
  const avgOrder = sales.length > 0 ? totalRevenue / sales.length : 0

  const SortIcon = ({ col }: { col: string }) => {
    if (sortConfig.key !== col) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-30" />
    return sortConfig.direction === 'asc' ? <ChevronUp className="w-3 h-3 ml-1 text-primary" /> : <ChevronDown className="w-3 h-3 ml-1 text-primary" />
  }



  if (error) return (
    <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
      <AlertTriangle className="w-12 h-12 text-red-500" />
      <h2 className="text-xl font-bold">Failed to Load Sales</h2>
      <p className="text-muted-foreground">{error}</p>
      <button onClick={() => fetchData()} className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-bold text-sm">Retry</button>
    </div>
  )

  return (
    <div className="container mx-auto max-w-7xl space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShoppingCart className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Sales Ledger</h1>
            <p className="text-sm text-muted-foreground">Complete transaction history with advanced filtering</p>
          </div>
        </div>
        <Link href="/sales/new">
          <Button className="bg-primary hover:bg-primary/90 flex items-center gap-2 shadow-sm h-11 px-6">
            <Plus className="w-4 h-4" /> Record New Sale
          </Button>
        </Link>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-card shadow-sm border-border overflow-hidden">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center shrink-0">
              <Hash className="w-5 h-5 text-purple-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Transactions</p>
              <p className="text-2xl font-black text-foreground">{sales.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card shadow-sm border-border overflow-hidden">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
              <DollarSign className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Revenue</p>
              <p className="text-2xl font-black text-emerald-500">${totalRevenue.toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card shadow-sm border-border overflow-hidden">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Avg. Order Value</p>
              <p className="text-2xl font-black text-blue-500">${avgOrder.toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* TABLE CARD */}
      <Card className="bg-card shadow-sm border-border overflow-hidden">
        {/* FILTERS */}
        <div className="p-4 border-b bg-muted/20 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by ID, product, or buyer..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-9 bg-background shadow-sm h-9 text-sm"
            />
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Filter className="w-3.5 h-3.5" />
              <select value={filterRegion} onChange={e => setFilterRegion(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2 text-xs shadow-sm outline-none focus:ring-1 focus:ring-primary">
                <option value="ALL">All Regions</option>
                {regions.map(r => <option key={r.region_id} value={r.region_name}>{r.region_name}</option>)}
              </select>
            </div>
            <span className="text-[10px] text-muted-foreground bg-muted px-2 py-1 rounded font-semibold">{filtered.length} records</span>
          </div>
        </div>

        {/* TABLE */}
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/40 text-muted-foreground text-[10px] uppercase tracking-widest font-bold border-b">
              <tr>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('sale_id')}>
                  <div className="flex items-center">Sale ID <SortIcon col="sale_id" /></div>
                </th>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('sale_date')}>
                  <div className="flex items-center">Date <SortIcon col="sale_date" /></div>
                </th>
                <th className="px-5 py-3.5">Product Name</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Region</th>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('sale_status')}>
                  <div className="flex items-center">Status <SortIcon col="sale_status" /></div>
                </th>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('total_amount')}>
                  <div className="flex items-center">Amount <SortIcon col="total_amount" /></div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-background">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse bg-muted/20">
                    <td className="px-5 py-4"><div className="h-4 bg-muted rounded w-16"></div></td>
                    <td className="px-5 py-4">
                      <div className="h-4 bg-muted rounded w-24 mb-1"></div>
                      <div className="h-3 bg-muted rounded w-16"></div>
                    </td>
                    <td className="px-5 py-4"><div className="h-4 bg-muted rounded w-32"></div></td>
                    <td className="px-5 py-4"><div className="h-4 bg-muted rounded w-20"></div></td>
                    <td className="px-5 py-4"><div className="h-4 bg-muted rounded w-16"></div></td>
                    <td className="px-5 py-4"><div className="h-6 bg-muted rounded w-24"></div></td>
                    <td className="px-5 py-4"><div className="h-4 bg-muted rounded w-16"></div></td>
                  </tr>
                ))
              ) : filtered.map(s => (
                <tr key={s.sale_id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-3.5 font-mono font-medium text-muted-foreground">#{s.sale_id}</td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-foreground">{new Date(s.sale_date).toLocaleDateString()}</div>
                    <div className="text-[10px] text-muted-foreground">{new Date(s.sale_date).toLocaleTimeString()}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    {s.products_sold ? s.products_sold.split(',').map((p: string, i: number) => (
                      <div key={i} className="flex items-center gap-1.5 mb-0.5 last:mb-0">
                        <span className="w-1 h-1 rounded-full bg-primary/40" />
                        <span className="text-xs line-clamp-1 font-medium">{p.trim()}</span>
                      </div>
                    )) : 'N/A'}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-muted-foreground">
                    {s.categories_sold ? s.categories_sold.split(',').map((c: string, i: number) => (
                       <span key={i} className="block">{c.trim()}</span>
                    )) : 'N/A'}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="bg-muted px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-tight">{s.sale_region || 'Global'}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <SaleStatusBadge status={s.sale_status} />
                  </td>
                  <td className="px-5 py-3.5 font-bold text-emerald-500 text-base">${parseFloat(s.total_amount).toFixed(2)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="text-center py-16 text-muted-foreground">No records found for selected filters</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
