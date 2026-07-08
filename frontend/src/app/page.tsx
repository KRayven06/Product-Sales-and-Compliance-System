"use client"

import React, { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ShieldCheck, ShieldAlert, Loader2, Percent, Bell, History, DollarSign, TrendingUp, AlertTriangle, ArrowRight, Scale, ShoppingCart } from "lucide-react"
import { useTheme } from '@/app/providers'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, PieChart, Pie, AreaChart, Area, Legend } from 'recharts'
import { SemanticIndicator, getSemanticColor } from '@/components/ui/semantic-indicator'
import { CustomStackedBar } from '@/components/ui/custom-stacked-bar'

export default function Dashboard() {
  const { theme } = useTheme()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [summary, setSummary] = useState<any>(null)
  const [graphData, setGraphData] = useState<any>(null)
  const [products, setProducts] = useState<any[]>([])
  const [sales, setSales] = useState<any[]>([])
  const [compliance, setCompliance] = useState<any[]>([])

  useEffect(() => {
    Promise.all([
      fetch('/api/dashboard-summary').then(r => r.json()),
      fetch('/api/graph-data').then(r => r.json()),
      fetch('/api/products').then(r => r.json()),
      fetch('/api/sales').then(r => r.json()),
      fetch('/api/compliance?status=NON_COMPLIANT').then(r => r.json()),
    ]).then(([sData, gData, pData, salesData, compData]) => {
      if (sData.success) setSummary(sData.data)
      if (gData.success) setGraphData(gData.data)
      if (pData.success) setProducts(pData.data)
      if (salesData.success) setSales(salesData.data)
      if (compData && compData.success) setCompliance(compData.data)
    }).catch(err => setError(err.message || 'Failed to load dashboard data'))
      .finally(() => setLoading(false))
  }, [])

  const derived = useMemo(() => {
    if (!summary || !graphData) return { topViolators: [], recentSales: [] }
    const violationsByProduct = products
      .filter(p => p.compliance_status === 'NON_COMPLIANT')
      .map(p => ({
        id: p.product_id,
        name: p.product_name,
        count: p.violations_count || 1,
        critical: p.severity_level === 4 ? 1 : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
    return { topViolators: violationsByProduct, recentSales: sales.slice(0, 5) }
  }, [products, sales, summary, graphData])

  if (error) return (
    <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
      <AlertTriangle className="w-10 h-10 text-destructive" />
      <h2 className="text-xl font-semibold">Failed to Load Dashboard</h2>
      <p className="text-muted-foreground">{error}</p>
      <button onClick={() => window.location.reload()} className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium text-sm">Retry</button>
    </div>
  )

  if (loading || !summary || !graphData) return (
    <div className="flex items-center justify-center h-[70vh]">
      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
    </div>
  )

  const compRate = summary.total_products > 0 ? Math.round((summary.compliant / summary.total_products) * 100) : 0

  const axisColor = theme === 'dark' ? '#A1A1AA' : '#64748B'
  const axisLineColor = theme === 'dark' ? '#A1A1AA' : '#CBD5E1'
  const gridColor = theme === 'dark' ? '#2A2A30' : '#E2E8F0'
  const plotBg = theme === 'dark' ? 'bg-transparent' : 'bg-[#FCFCFD]'

  const CustomTooltip = ({ active, payload, label, formatter }: any) => {
    if (active && payload && payload.length) {
      let renderPayload = payload;
      if (payload.length === 1 && payload[0].dataKey === 'total') {
        const p = payload[0].payload;
        if (p.compliant !== undefined && p.nonCompliant !== undefined) {
           renderPayload = [
             { name: 'Compliant', value: p.compliant, color: getSemanticColor('Compliant') },
             { name: 'Non-Compliant', value: p.nonCompliant, color: getSemanticColor('Non-Compliant') }
           ];
        }
      }
      return (
        <div className="p-3 bg-surface border border-border rounded-xl shadow-xl">
          {label && (
            <p className="font-bold text-sm text-foreground mb-2">{label}</p>
          )}
          <div className="space-y-1.5">
            {renderPayload.map((entry: any, index: number) => (
              <div key={index} className="flex items-center gap-2.5 text-sm">
                 <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || getSemanticColor(entry.name) }} />
                 <span className="text-muted-foreground font-medium">{entry.name}:</span>
                 <span className="font-semibold text-foreground">{formatter && typeof entry.value === 'number' ? formatter(entry.value) : entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      )
    }
    return null
  }

  return (
    <div className="container mx-auto max-w-7xl space-y-8">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Unified view of products, compliance, and sales performance</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/sales/new">
            <button className="h-9 px-4 border border-input bg-surface hover:bg-muted text-foreground text-sm font-medium rounded-md transition-colors flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" /> New Sale
            </button>
          </Link>
          <Link href="/products/create">
            <button className="h-9 px-4 bg-primary text-primary-foreground text-sm font-medium rounded-md hover:bg-primary/90 transition-colors flex items-center gap-2">
              <Package className="w-4 h-4" /> Register Product
            </button>
          </Link>
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Products', value: summary.total_products, icon: <Package className="w-4 h-4 text-muted-foreground" />, sub: `${summary.compliant} cleared · ${summary.non_compliant} flagged` },
          { label: 'Compliance Rate', value: `${compRate}%`, icon: <ShieldCheck className="w-4 h-4 text-success" />, sub: `${summary.compliant} of ${summary.total_products} products`, valColor: 'text-foreground' },
          { label: 'Active Violations', value: summary.violations || 0, icon: <ShieldAlert className="w-4 h-4 text-destructive" />, sub: 'Detected system-wide', valColor: summary.violations > 0 ? 'text-destructive' : 'text-foreground' },
          { label: 'Sales Transactions', value: summary.sales_count, icon: <ShoppingCart className="w-4 h-4 text-muted-foreground" />, sub: 'Processed all time' },
          { label: 'Total Revenue', value: `$${parseInt(summary.revenue).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`, icon: <DollarSign className="w-4 h-4 text-muted-foreground" />, sub: 'Earned' }
        ].map((kpi, i) => (
          <Card key={i} className="bg-surface shadow-sm border-border overflow-hidden hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-muted-foreground">{kpi.label}</p>
                {kpi.icon}
              </div>
              <p className={`text-2xl font-semibold mt-1 ${kpi.valColor || 'text-foreground'}`}>{kpi.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{kpi.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* CHARTS ROW 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-surface shadow-sm border-border">
          <CardHeader className="py-5 px-6">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">Revenue Over Time</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 pb-6 px-6">
            <div className={`h-[280px] w-full ${plotBg} rounded-lg p-2`}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={graphData.salesTrend.map((s: any) => ({
                  date: new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                  amount: parseFloat(s.revenue)
                }))} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18}/>
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="date" stroke={axisLineColor} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} dy={10} />
                  <YAxis stroke={axisLineColor} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} dx={-10} />
                  <Tooltip content={<CustomTooltip formatter={(v: any) => `$${parseFloat(v).toFixed(2)}`} />} cursor={{ stroke: theme === 'dark' ? '#2A2A30' : '#E2E8F0', strokeWidth: 1, strokeDasharray: '4 4' }} />
                  <Area type="monotone" dataKey="amount" name="Revenue" stroke="#2563EB" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" activeDot={{ r: 6, fill: '#fff', stroke: '#2563EB', strokeWidth: 2 }} dot={false} strokeLinecap="round" strokeLinejoin="round" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1 bg-surface shadow-sm border-border">
          <CardHeader className="py-5 px-6">
            <CardTitle className="text-sm font-medium text-foreground">Compliance Overview</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 pb-6">
            <div className={`h-[280px] w-full flex flex-col items-center justify-center ${plotBg} rounded-lg p-2 mx-4 max-w-[calc(100%-2rem)]`}>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={[
                      { name: 'Compliant', value: parseInt(summary.compliant) || 0, color: getSemanticColor('Compliant') },
                      { name: 'Non-Compliant', value: parseInt(summary.non_compliant) || 0, color: getSemanticColor('Non-Compliant') },
                      { name: 'Pending', value: parseInt(summary.pending) || 0, color: getSemanticColor('Pending') }
                    ].filter(d => d.value > 0)} cx="50%" cy="50%" innerRadius={70} outerRadius={85} paddingAngle={2} dataKey="value" stroke="none">
                    {[
                      { name: 'Compliant', value: parseInt(summary.compliant) || 0, color: getSemanticColor('Compliant') },
                      { name: 'Non-Compliant', value: parseInt(summary.non_compliant) || 0, color: getSemanticColor('Non-Compliant') },
                      { name: 'Pending', value: parseInt(summary.pending) || 0, color: getSemanticColor('Pending') }
                    ].filter(d => d.value > 0).map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-3 text-[11px] md:text-xs font-medium text-muted-foreground mt-2 whitespace-nowrap">
                <div className="flex items-center gap-1.5"><SemanticIndicator status="Compliant" /> Compliant</div>
                <div className="flex items-center gap-1.5"><SemanticIndicator status="Non-Compliant" /> Non-Compliant</div>
                <div className="flex items-center gap-1.5"><SemanticIndicator status="Pending" /> Pending</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CHARTS ROW 2: Bar Chart + Top Violators */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-surface shadow-sm border-border">
          <CardHeader className="py-5 px-6">
            <CardTitle className="text-sm font-medium text-foreground">Compliance by Category</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 pb-6 px-6">
            <div className={`h-[260px] w-full ${plotBg} rounded-lg p-2`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={Object.values(graphData.categoryChart.reduce((acc: any, d: any) => {
                  const cat = d.category || 'Uncategorized';
                  if (!acc[cat]) acc[cat] = { name: cat, compliant: 0, nonCompliant: 0, pending: 0, total: 0 };
                  if (d.status === 'COMPLIANT') acc[cat].compliant += d.count;
                  else if (d.status === 'NON_COMPLIANT') acc[cat].nonCompliant += d.count;
                  else if (d.status === 'PENDING') acc[cat].pending += d.count;
                  acc[cat].total = acc[cat].compliant + acc[cat].nonCompliant;
                  return acc;
                }, {}))} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" stroke={axisLineColor} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} dy={10} />
                  <YAxis stroke={axisLineColor} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} dx={-10} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: theme === 'dark' ? '#2A2A30' : '#E2E8F0', opacity: 0.4 }} />
                  <Bar dataKey="total" shape={<CustomStackedBar topKey="compliant" bottomKey="nonCompliant" topColor={getSemanticColor('Compliant')} bottomColor={getSemanticColor('Non-Compliant')} />} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 text-[11px] md:text-xs font-medium text-muted-foreground mt-2 whitespace-nowrap">
                <div className="flex items-center gap-1.5"><SemanticIndicator status="Compliant" /> Compliant</div>
                <div className="flex items-center gap-1.5"><SemanticIndicator status="Non-Compliant" /> Non-Compliant</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1 bg-surface shadow-sm border-border flex flex-col">
          <CardHeader className="py-5 px-6 border-b border-border/50">
            <CardTitle className="text-sm font-medium text-foreground flex items-center justify-between">
              Top Flagged Products
              <Link href="/compliance" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">View All <ArrowRight className="w-3 h-3" /></Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <div className="divide-y divide-border/50">
              {derived.topViolators.map((v, idx) => (
                <Link key={v.id} href={`/products/${v.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-muted/30 transition-colors group">
                  <div className="flex items-center gap-4">
                    <div className="w-6 h-6 rounded-md bg-destructive/10 flex items-center justify-center text-destructive text-xs font-semibold">{idx + 1}</div>
                    <div>
                      <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{v.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{v.count} violation{v.count !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                </Link>
              ))}
              {derived.topViolators.length === 0 && (
                <div className="p-8 text-center">
                  <p className="text-sm text-muted-foreground">No flagged products</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-surface shadow-sm border-border flex flex-col">
          <CardHeader className="py-5 px-6 border-b border-border/50">
            <CardTitle className="text-sm font-medium text-foreground flex items-center justify-between">
              Recent Transactions
              <Link href="/sales" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">View All <ArrowRight className="w-3 h-3" /></Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <div className="divide-y divide-border/50">
              {derived.recentSales.map((s: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between px-6 py-4 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center border border-border/50">
                      <ShoppingCart className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Sale #{s.sale_id}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(s.sale_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-foreground">${parseFloat(s.total_amount).toFixed(2)}</span>
                </div>
              ))}
              {derived.recentSales.length === 0 && (
                <div className="p-8 text-center text-sm text-muted-foreground">No transactions yet.</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
