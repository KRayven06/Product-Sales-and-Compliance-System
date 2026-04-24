"use client"

import React, { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ShieldCheck, ShieldAlert, Loader2, Percent, Bell, History, DollarSign, TrendingUp, AlertTriangle, ArrowRight, Scale, Zap, ShoppingCart } from "lucide-react"
import { useTheme } from '@/app/providers'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, PieChart, Pie, AreaChart, Area, Legend } from 'recharts'

export default function Dashboard() {
  const { theme } = useTheme()
  const [loading, setLoading] = useState(true)
  const [analytics, setAnalytics] = useState<any>({
    totalProducts: 0, totalSales: 0, compliant: 0, nonCompliant: 0,
    pending: 0, compliancePercentage: 0, salesOverTime: []
  })
  const [products, setProducts] = useState<any[]>([])
  const [compliance, setCompliance] = useState<any[]>([])
  const [sales, setSales] = useState<any[]>([])

  useEffect(() => {
    Promise.all([
      fetch('/api/analytics').then(r => r.json()),
      fetch('/api/products').then(r => r.json()),
      fetch('/api/compliance').then(r => r.json()),
      fetch('/api/sales').then(r => r.json()),
    ]).then(([aData, pData, cData, sData]) => {
      if (aData.success) setAnalytics(aData.data)
      if (pData.success) setProducts(pData.data)
      if (cData.success) setCompliance(cData.data)
      if (sData.success) setSales(sData.data)
    }).catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const getDerivedStatus = (s: string) => {
    if (!s) return 'COMPLIANT'
    if (s.includes('NON_COMPLIANT')) return 'NON_COMPLIANT'
    if (s.includes('PENDING')) return 'PENDING'
    return 'COMPLIANT'
  }

  // Derived stats from real data
  const derived = useMemo(() => {
    const compliantProducts = products.filter(p => getDerivedStatus(p.compliance_status) === 'COMPLIANT')
    const nonCompliantProducts = products.filter(p => getDerivedStatus(p.compliance_status) === 'NON_COMPLIANT')
    const violations = compliance.filter(c => c.status === 'NON_COMPLIANT')
    const criticalCount = violations.filter(v => v.severity === 'CRITICAL').length
    const highCount = violations.filter(v => v.severity === 'HIGH').length

    // Revenue from sales
    const totalRevenue = sales.reduce((sum: number, s: any) => sum + parseFloat(s.total_amount || 0), 0)

    // Products by category
    const byCategory: Record<string, { total: number, compliant: number, nonCompliant: number }> = {}
    products.forEach(p => {
      const cat = p.category || 'Uncategorized'
      if (!byCategory[cat]) byCategory[cat] = { total: 0, compliant: 0, nonCompliant: 0 }
      byCategory[cat].total++
      if (getDerivedStatus(p.compliance_status) === 'COMPLIANT') byCategory[cat].compliant++
      else byCategory[cat].nonCompliant++
    })
    const categoryData = Object.entries(byCategory).map(([name, v]) => ({ name, ...v }))

    // Top violating products
    const violationsByProduct: Record<number, { name: string, count: number, critical: number }> = {}
    violations.forEach(v => {
      if (!violationsByProduct[v.product_id]) violationsByProduct[v.product_id] = { name: v.product_name, count: 0, critical: 0 }
      violationsByProduct[v.product_id].count++
      if (v.severity === 'CRITICAL') violationsByProduct[v.product_id].critical++
    })
    const topViolators = Object.entries(violationsByProduct)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([id, v]) => ({ id: parseInt(id), ...v }))

    // Recent sales with compliance info
    const recentSales = sales.slice(0, 5)

    return {
      compliantProducts, nonCompliantProducts, violations,
      criticalCount, highCount, totalRevenue,
      categoryData, topViolators, recentSales
    }
  }, [products, compliance, sales])

  // Pie chart data
  const pieData = [
    { name: 'Compliant', value: derived.compliantProducts.length, color: '#10b981' },
    { name: 'Non-Compliant', value: derived.nonCompliantProducts.length, color: '#ef4444' },
  ].filter(d => d.value > 0)

  const compRate = products.length > 0 ? Math.round((derived.compliantProducts.length / products.length) * 100) : 0

  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#0f172a' : '#fff',
    border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`,
    borderRadius: '8px', fontSize: '12px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
  }
  const axisColor = theme === 'dark' ? '#94a3b8' : '#64748b'
  const gridColor = theme === 'dark' ? '#334155' : '#e2e8f0'

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-12 h-12 text-primary animate-spin" /></div>

  return (
    <div className="container mx-auto max-w-7xl space-y-8">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Unified view of products, compliance, and sales performance</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/products/create">
            <button className="h-9 px-4 bg-primary text-primary-foreground text-xs font-bold rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-1.5 shadow-sm">
              <Package className="w-3.5 h-3.5" /> Register Product
            </button>
          </Link>
          <Link href="/sales/new">
            <button className="h-9 px-4 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-colors flex items-center gap-1.5 shadow-sm">
              <ShoppingCart className="w-3.5 h-3.5" /> New Sale
            </button>
          </Link>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="bg-card shadow-sm border-border overflow-hidden group hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center"><Package className="w-5 h-5 text-blue-500" /></div>
            </div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Products</p>
            <p className="text-3xl font-black text-foreground mt-1">{products.length}</p>
            <p className="text-[10px] text-muted-foreground mt-1">{derived.compliantProducts.length} cleared · {derived.nonCompliantProducts.length} flagged</p>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-sm border-border overflow-hidden group hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center"><ShieldCheck className="w-5 h-5 text-emerald-500" /></div>
            </div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Compliance Rate</p>
            <p className="text-3xl font-black text-emerald-500 mt-1">{compRate}%</p>
            <p className="text-[10px] text-muted-foreground mt-1">{derived.compliantProducts.length} of {products.length} products</p>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-sm border-border overflow-hidden group hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center"><ShieldAlert className="w-5 h-5 text-red-500" /></div>
            </div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Violations</p>
            <p className="text-3xl font-black text-red-500 mt-1">{derived.violations.length}</p>
            <p className="text-[10px] text-muted-foreground mt-1">{derived.criticalCount} critical · {derived.highCount} high</p>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-sm border-border overflow-hidden group hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center"><ShoppingCart className="w-5 h-5 text-purple-500" /></div>
            </div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Sales</p>
            <p className="text-3xl font-black text-purple-500 mt-1">{sales.length}</p>
            <p className="text-[10px] text-muted-foreground mt-1">transactions processed</p>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-sm border-border overflow-hidden group hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center"><DollarSign className="w-5 h-5 text-amber-500" /></div>
            </div>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Revenue</p>
            <p className="text-3xl font-black text-amber-500 mt-1">${derived.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</p>
            <p className="text-[10px] text-muted-foreground mt-1">total earned</p>
          </CardContent>
        </Card>
      </div>

      {/* CHARTS ROW 1: Revenue + Compliance Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3 bg-card shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-sm"><TrendingUp className="w-4 h-4 text-primary" /> Revenue Over Time</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 pb-4">
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.salesOverTime.map((s: any) => ({
                  date: new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                  amount: parseFloat(s.amount)
                }))} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="date" stroke={axisColor} tick={{ fill: axisColor, fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis stroke={axisColor} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => [`$${parseFloat(v).toFixed(2)}`, 'Revenue']} />
                  <Area type="monotone" dataKey="amount" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 bg-card shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-sm"><Percent className="w-4 h-4 text-primary" /> Compliance Status</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 pb-4">
            <div className="h-[280px] w-full flex flex-col items-center justify-center">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={4} dataKey="value">
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex items-center gap-6 text-xs font-bold mt-2">
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Compliant ({derived.compliantProducts.length})</div>
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Non-Compliant ({derived.nonCompliantProducts.length})</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CHARTS ROW 2: Category breakdown + Top Violators */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3 bg-card shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-sm"><Scale className="w-4 h-4 text-primary" /> Compliance by Category</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 pb-4">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={derived.categoryData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" stroke={axisColor} tick={{ fill: axisColor, fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis stroke={axisColor} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                  <Bar dataKey="compliant" name="Compliant" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} stackId="stack" />
                  <Bar dataKey="nonCompliant" name="Non-Compliant" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} stackId="stack" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* TOP VIOLATORS */}
        <Card className="lg:col-span-2 bg-card shadow-sm border-border overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-sm"><AlertTriangle className="w-4 h-4 text-red-500" /> Top Flagged Products</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <div className="divide-y divide-border">
              {derived.topViolators.map((v, idx) => (
                <Link key={v.id} href={`/products/${v.id}`} className="flex items-center justify-between p-4 hover:bg-muted/20 transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500 font-black text-sm">{idx + 1}</div>
                    <div>
                      <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">{v.name}</p>
                      <p className="text-[10px] text-muted-foreground">{v.count} violation{v.count !== 1 ? 's' : ''} · {v.critical} critical</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </Link>
              ))}
              {derived.topViolators.length === 0 && (
                <div className="p-8 text-center">
                  <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
                  <p className="text-sm font-semibold text-emerald-600">No flagged products</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* BOTTOM ROW: Recent Sales + Live Compliance Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* RECENT SALES */}
        <Card className="bg-card shadow-sm border-border overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-sm"><DollarSign className="w-4 h-4 text-primary" /> Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <div className="divide-y divide-border">
              {derived.recentSales.map((s: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-4 hover:bg-muted/10 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-purple-500/10 flex items-center justify-center">
                      <ShoppingCart className="w-4 h-4 text-purple-500" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">Sale #{s.sale_id}</p>
                      <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <History className="w-3 h-3" />
                        {new Date(s.sale_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-black text-foreground">${parseFloat(s.total_amount).toFixed(2)}</span>
                </div>
              ))}
              {derived.recentSales.length === 0 && (
                <div className="p-8 text-center text-sm text-muted-foreground">No transactions yet.</div>
              )}
            </div>
          </CardContent>
          <div className="p-3 border-t border-border mt-auto">
            <Link href="/sales" className="text-xs text-primary hover:underline flex items-center justify-center gap-1 font-bold">View All Sales <ArrowRight className="w-3 h-3" /></Link>
          </div>
        </Card>

        {/* LIVE COMPLIANCE FEED */}
        <Card className="bg-card shadow-sm border-border overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-sm"><Bell className="w-4 h-4 text-primary" /> Compliance Activity</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <div className="divide-y divide-border">
              {compliance.filter(c => c.status === 'NON_COMPLIANT').slice(0, 6).map((c: any, idx: number) => (
                <Link key={idx} href={`/products/${c.product_id}`} className="flex items-center justify-between p-4 hover:bg-muted/10 transition-colors group">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${c.severity === 'CRITICAL' ? 'bg-red-500/10' : 'bg-amber-500/10'}`}>
                      {c.severity === 'CRITICAL' ? <ShieldAlert className="w-4 h-4 text-red-500" /> : <AlertTriangle className="w-4 h-4 text-amber-500" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">{c.product_name}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{c.regulation_name} — {c.rule_violated}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ml-2 ${
                    c.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-600 border border-red-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                  }`}>{c.severity}</span>
                </Link>
              ))}
              {compliance.filter(c => c.status === 'NON_COMPLIANT').length === 0 && (
                <div className="p-8 text-center">
                  <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
                  <p className="text-sm font-semibold text-emerald-600">All products compliant</p>
                </div>
              )}
            </div>
          </CardContent>
          <div className="p-3 border-t border-border mt-auto">
            <Link href="/compliance" className="text-xs text-primary hover:underline flex items-center justify-center gap-1 font-bold">View All Evaluations <ArrowRight className="w-3 h-3" /></Link>
          </div>
        </Card>
      </div>
    </div>
  )
}
