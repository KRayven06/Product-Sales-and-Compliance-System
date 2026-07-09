"use client"

import React, { useEffect, useState, useMemo } from 'react'
import { Card, CardContent } from "@/components/ui/card"
import { ShoppingCart, Plus, Search, ArrowUpDown, ChevronDown, ChevronUp, Filter, DollarSign, TrendingUp, Hash, AlertTriangle } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SearchInput } from "@/components/ui/search-input"
import Link from 'next/link'
import { StatusBadge } from '@/components/Badges'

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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Sales Ledger</h1>
          <p className="text-sm text-muted-foreground mt-1">Complete transaction history with advanced filtering</p>
        </div>
        <Link href="/sales/new">
          <button className="h-9 px-4 bg-primary text-primary-foreground text-sm font-medium rounded-md hover:bg-primary/90 transition-colors flex items-center gap-2">
            <Plus className="w-4 h-4" /> Record New Sale
          </button>
        </Link>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Total Transactions', value: sales.length, icon: <Hash className="w-4 h-4 text-muted-foreground" /> },
          { label: 'Total Revenue', value: `$${totalRevenue.toFixed(2)}`, icon: <DollarSign className="w-4 h-4 text-muted-foreground" /> },
          { label: 'Avg. Order Value', value: `$${avgOrder.toFixed(2)}`, icon: <TrendingUp className="w-4 h-4 text-muted-foreground" /> }
        ].map((stat, i) => (
          <Card key={i} className="bg-surface shadow-sm border-border overflow-hidden hover:-translate-y-0.5 transition-transform duration-200">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                <p className="text-xl font-semibold mt-1 text-foreground">{stat.value}</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-background flex items-center justify-center border border-border/50">{stat.icon}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* TABLE CARD */}
      <Card className="bg-surface shadow-sm border-border overflow-hidden flex flex-col">
        {/* FILTERS */}
        <div className="p-4 border-b border-border/50 bg-background/50 flex flex-col md:flex-row gap-4 items-center justify-between">
          <SearchInput 
            wrapperClassName="w-full md:w-72 shrink-0"
            placeholder="Search by ID, product, or buyer..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
          <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            <div className="flex items-center gap-2">
              <Select value={`${sortConfig.key}-${sortConfig.direction}`} onValueChange={(val) => {
                const [key, direction] = val.split('-');
                setSortConfig({ key, direction: direction as 'asc' | 'desc' });
              }}>
                <SelectTrigger className="min-w-[220px] w-auto h-9 whitespace-nowrap">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    <SelectValue placeholder="Sort by..." />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sale_date-desc">Newest First</SelectItem>
                  <SelectItem value="sale_date-asc">Oldest First</SelectItem>
                  <SelectItem value="product_name-asc">Name (A-Z)</SelectItem>
                  <SelectItem value="product_name-desc">Name (Z-A)</SelectItem>
                  <SelectItem value="total_amount-desc">Amount (High to Low)</SelectItem>
                  <SelectItem value="total_amount-asc">Amount (Low to High)</SelectItem>
                  <SelectItem value="sale_id-asc">ID (Low to High)</SelectItem>
                  <SelectItem value="sale_id-desc">ID (High to Low)</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterRegion} onValueChange={setFilterRegion}>
                <SelectTrigger className="w-[160px] h-9">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Filter className="w-3.5 h-3.5" />
                    <SelectValue placeholder="All Regions" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Regions</SelectItem>
                  {regions.map(r => <SelectItem key={r.region_id} value={r.region_name}>{r.region_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <span className="text-xs text-muted-foreground px-1">{filtered.length} records</span>
          </div>
        </div>

        {/* TABLE */}
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-muted/30 text-muted-foreground text-xs font-medium border-b border-border/50 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-3">Sale ID</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Product Name</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3">Region</th>
                <th className="px-6 py-3">Quantity</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 bg-surface">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-16"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-24 mb-1"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-32"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-20"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-16"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-12"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-16"></div></td>
                    <td className="px-6 py-4"><div className="h-6 bg-muted rounded w-24"></div></td>
                  </tr>
                ))
              ) : filtered.map(s => (
                <tr key={s.sale_id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-6 py-4 font-mono font-medium text-muted-foreground text-xs">#{s.sale_id}</td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-foreground">{new Date(s.sale_date).toLocaleDateString()}</div>
                  </td>
                  <td className="px-6 py-4">
                    {s.products_sold ? s.products_sold.split(',').map((p: string, i: number) => {
                      const match = p.trim().match(/^(.*?)\s*\(x(\d+)\)$/);
                      return (
                        <div key={i} className="flex items-center mb-1 last:mb-0">
                          <span className="text-sm font-medium">{match ? match[1] : p.trim()}</span>
                        </div>
                      )
                    }) : 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm text-muted-foreground">
                    {s.categories_sold ? s.categories_sold.split(',').map((c: string, i: number) => (
                       <span key={i} className="block">{c.trim()}</span>
                    )) : 'N/A'}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-medium text-muted-foreground">{s.sale_region || 'Global'}</span>
                  </td>
                  <td className="px-6 py-4">
                    {s.products_sold ? s.products_sold.split(',').map((p: string, i: number) => {
                      const match = p.trim().match(/^(.*?)\s*\(x(\d+)\)$/);
                      return (
                        <div key={i} className="flex items-center mb-1 last:mb-0">
                          <span className="text-sm text-muted-foreground tabular-nums font-medium">{match ? match[2] : '1'}</span>
                        </div>
                      )
                    }) : 'N/A'}
                  </td>
                  <td className="px-6 py-4 font-medium text-foreground">${parseFloat(s.total_amount).toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <StatusBadge status={s.sale_status} />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="text-center py-16 text-muted-foreground">
                  <ShoppingCart className="w-8 h-8 mx-auto mb-3 text-muted-foreground/30" />
                  <p className="text-sm font-medium">No records found for selected filters</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
