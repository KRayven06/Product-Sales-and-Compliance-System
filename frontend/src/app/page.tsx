"use client"

import React, { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ShieldCheck, ShieldAlert, Loader2, Percent, Bell, History, DollarSign, TrendingUp, AlertTriangle, ArrowRight, Scale, ShoppingCart, Activity, BarChart3, ClipboardCheck, Clock, ChevronLeft, ChevronRight } from "lucide-react"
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
  const [revenueMonth, setRevenueMonth] = useState<Date>(new Date())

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
    if (!summary || !graphData) return { topViolators: [], recentSales: [], topRegulations: [], recentActivity: [], systemStats: {} as any }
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

    // Top Regulations by violation count
    const regMap: Record<string, { name: string, count: number, severity: string }> = {}
    compliance.forEach(c => {
      if (c.evaluatedRules && c.evaluatedRules.length > 0) {
        c.evaluatedRules.filter((r: any) => r.status === 'FAIL').forEach((r: any) => {
          const reg = r.regulationName || 'Unknown'
          if (!regMap[reg]) regMap[reg] = { name: reg, count: 0, severity: r.severity || 'MEDIUM' }
          regMap[reg].count++
          if (r.severity === 'CRITICAL') regMap[reg].severity = 'CRITICAL'
          else if (r.severity === 'HIGH' && regMap[reg].severity !== 'CRITICAL') regMap[reg].severity = 'HIGH'
        })
      } else if (c.executiveSummary?.status === 'NON_COMPLIANT') {
        // Fallback if rules are empty but product is non-compliant
        const reg = 'Unknown Regulation'
        if (!regMap[reg]) regMap[reg] = { name: reg, count: 0, severity: 'MEDIUM' }
        regMap[reg].count++
      }
    })
    const topRegulations = Object.values(regMap).sort((a, b) => b.count - a.count).slice(0, 5)
    const maxRegCount = topRegulations.length > 0 ? topRegulations[0].count : 1

    // Recent Activity feed from real data
    const activityItems: { text: string, time: string, type: string }[] = []
    const sortedCompliance = [...compliance].sort((a, b) => new Date(b.executiveSummary?.timestamp || 0).getTime() - new Date(a.executiveSummary?.timestamp || 0).getTime())
    sortedCompliance.slice(0, 3).forEach(c => {
      const isViolation = c.executiveSummary?.status === 'NON_COMPLIANT'
      activityItems.push({
        text: isViolation
          ? `Violation detected in ${c.productName}`
          : `Compliance check passed for ${c.productName}`,
        time: new Date(c.executiveSummary?.timestamp || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        type: isViolation ? 'error' : 'success'
      })
    })
    const sortedSales = [...sales].sort((a, b) => new Date(b.sale_date).getTime() - new Date(a.sale_date).getTime())
    sortedSales.slice(0, 2).forEach(s => {
      activityItems.push({
        text: `Sale #${s.sale_id} completed — $${parseFloat(s.total_amount).toFixed(0)}`,
        time: new Date(s.sale_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        type: 'info'
      })
    })
    const recentProducts = [...products].sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
    recentProducts.slice(0, 1).forEach(p => {
      activityItems.push({
        text: `Product "${p.product_name}" registered`,
        time: new Date(p.created_at || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        type: 'success'
      })
    })
    const recentActivity = activityItems.slice(0, 6)

    // System Stats
    const today = new Date().toDateString()
    const productsToday = products.filter(p => new Date(p.created_at || 0).toDateString() === today).length
    const salesToday = sales.filter(s => new Date(s.sale_date).toDateString() === today).length
    const pendingReviews = compliance.filter(c => c.status === 'PENDING').length
    const resolved = compliance.filter(c => c.status === 'COMPLIANT').length
    const totalChecks = compliance.length
    const systemStats = { productsToday, salesToday, pendingReviews, resolved, totalChecks, totalProducts: products.length }

    return { topViolators: violationsByProduct, recentSales: sales.slice(0, 5), topRegulations, maxRegCount, recentActivity, systemStats }
  }, [products, sales, summary, graphData, compliance])

  useEffect(() => {
    if (graphData && graphData.salesTrend && graphData.salesTrend.length > 0) {
      const latest = new Date(graphData.salesTrend[graphData.salesTrend.length - 1].date);
      setRevenueMonth(new Date(latest.getFullYear(), latest.getMonth(), 1));
    }
  }, [graphData])

  const filteredRevenueData = useMemo(() => {
    if (!graphData || !graphData.salesTrend) return [];
    return graphData.salesTrend
      .filter((s: any) => {
        const d = new Date(s.date);
        return d.getMonth() === revenueMonth.getMonth() && d.getFullYear() === revenueMonth.getFullYear();
      })
      .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((s: any) => ({
        date: new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        amount: parseFloat(s.revenue)
      }));
  }, [graphData, revenueMonth]);

  const handlePrevMonth = () => {
    setRevenueMonth(prev => {
      const d = new Date(prev);
      d.setMonth(d.getMonth() - 1);
      return d;
    });
  };

  const handleNextMonth = () => {
    setRevenueMonth(prev => {
      const d = new Date(prev);
      d.setMonth(d.getMonth() + 1);
      return d;
    });
  };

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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Products', value: summary.total_products.toLocaleString('en-US'), icon: <Package className="w-4 h-4 text-muted-foreground" />, sub: `${summary.compliant} cleared · ${parseInt(summary.non_compliant || 0) + parseInt(summary.partially_compliant || 0)} flagged · ${summary.pending} pending` },
          { label: 'Compliance Rate', value: `${compRate}%`, icon: <ShieldCheck className="w-4 h-4 text-success" />, sub: `${summary.compliant} of ${summary.total_products} products`, valColor: 'text-foreground' },
          { label: 'Failed Rules', value: (summary.violations || 0).toLocaleString('en-US'), icon: <ShieldAlert className="w-4 h-4 text-destructive" />, sub: 'Detected system-wide', valColor: summary.violations > 0 ? 'text-destructive' : 'text-foreground' },
          { label: 'Sales Transactions', value: summary.sales_count.toLocaleString('en-US'), icon: <ShoppingCart className="w-4 h-4 text-muted-foreground" />, sub: 'Processed all time' },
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

      {/* DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* ROW 1: Revenue (8col) + Compliance Overview (4col) */}
        <Card className="lg:col-span-8 bg-surface shadow-sm border-border">
          <CardHeader className="py-5 px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">Revenue Over Time</CardTitle>
            <div className="flex items-center gap-2">
              <button onClick={handlePrevMonth} className="p-1 hover:bg-muted rounded-md transition-colors" title="Previous Month">
                <ChevronLeft className="w-4 h-4 text-muted-foreground" />
              </button>
              <span className="text-xs font-semibold text-foreground w-24 text-center">
                {revenueMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </span>
              <button onClick={handleNextMonth} className="p-1 hover:bg-muted rounded-md transition-colors" title="Next Month">
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="pt-0 pb-6 px-6">
            <div className={`h-[280px] w-full ${plotBg} rounded-lg p-2`}>
              {filteredRevenueData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={filteredRevenueData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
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
                    <Area isAnimationActive={false} type="monotone" dataKey="amount" name="Revenue" stroke="#2563EB" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" activeDot={{ r: 6, fill: '#fff', stroke: '#2563EB', strokeWidth: 2 }} dot={false} strokeLinecap="round" strokeLinejoin="round" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm font-medium">
                  No revenue data for {revenueMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 bg-surface shadow-sm border-border">
          <CardHeader className="py-5 px-6">
            <CardTitle className="text-sm font-medium text-foreground">Compliance Overview</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 pb-6">
            <div className={`h-[280px] w-full flex flex-col items-center justify-center ${plotBg} rounded-lg p-2`}>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={[
                      { name: 'Compliant', value: parseInt(summary.compliant) || 0, color: getSemanticColor('COMPLIANT') },
                      { name: 'Partially Compliant', value: parseInt(summary.partially_compliant) || 0, color: getSemanticColor('PARTIALLY_COMPLIANT') },
                      { name: 'Non-Compliant', value: parseInt(summary.non_compliant) || 0, color: getSemanticColor('NON_COMPLIANT') },
                      { name: 'Pending', value: parseInt(summary.pending) || 0, color: getSemanticColor('PENDING') }
                    ].filter(d => d.value > 0)} isAnimationActive={false} cx="50%" cy="50%" innerRadius={70} outerRadius={85} paddingAngle={2} dataKey="value" stroke="none">
                    {[
                      { name: 'Compliant', value: parseInt(summary.compliant) || 0, color: getSemanticColor('COMPLIANT') },
                      { name: 'Partially Compliant', value: parseInt(summary.partially_compliant) || 0, color: getSemanticColor('PARTIALLY_COMPLIANT') },
                      { name: 'Non-Compliant', value: parseInt(summary.non_compliant) || 0, color: getSemanticColor('NON_COMPLIANT') },
                      { name: 'Pending', value: parseInt(summary.pending) || 0, color: getSemanticColor('PENDING') }
                    ].filter(d => d.value > 0).map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-3 text-[11px] md:text-xs font-medium text-muted-foreground mt-2 flex-wrap px-4">
                <div className="flex items-center gap-1.5"><SemanticIndicator status="COMPLIANT" /> Compliant</div>
                <div className="flex items-center gap-1.5"><SemanticIndicator status="PARTIALLY_COMPLIANT" /> Partial</div>
                <div className="flex items-center gap-1.5"><SemanticIndicator status="NON_COMPLIANT" /> Non-Compliant</div>
                <div className="flex items-center gap-1.5"><SemanticIndicator status="PENDING" /> Pending</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ROW 2: Recent Transactions (4col) + Top Violations (4col) + Recent Activity (4col) */}
        <Card className="lg:col-span-4 bg-surface shadow-sm border-border flex flex-col">
          <CardHeader className="py-5 px-6 border-b border-border/50">
            <CardTitle className="text-sm font-medium text-foreground flex items-center justify-between">
              Recent Transactions
              <Link href="/sales" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">View All <ArrowRight className="w-3 h-3" /></Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <div className="divide-y divide-border/50">
              {derived.recentSales.map((s: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between px-6 py-3.5 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center border border-border/50">
                      <ShoppingCart className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Sale #{s.sale_id}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(s.sale_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-foreground tabular-nums">${parseFloat(s.total_amount).toFixed(2)}</span>
                </div>
              ))}
              {derived.recentSales.length === 0 && (
                <div className="p-8 text-center text-sm text-muted-foreground">No transactions yet.</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 bg-surface shadow-sm border-border flex flex-col hover:-translate-y-0.5 transition-all duration-200">
          <CardHeader className="py-5 px-6 border-b border-border/50">
            <CardTitle className="text-sm font-medium text-foreground flex items-center justify-between">
              <span className="flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-destructive" /> Top Violations</span>
              <Link href="/compliance" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">View All <ArrowRight className="w-3 h-3" /></Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <div className="divide-y divide-border/50">
              {derived.topRegulations.map((reg, idx) => (
                <div key={idx} className="flex items-center gap-3 px-6 py-3.5 hover:bg-muted/30 transition-colors">
                  <SemanticIndicator status={reg.severity === 'CRITICAL' ? 'Critical' : reg.severity === 'HIGH' ? 'High' : 'Warning'} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium text-foreground truncate">{reg.name}</span>
                      <span className="text-xs font-semibold text-foreground ml-2 shrink-0 tabular-nums">{reg.count}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-muted/50 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.round((reg.count / (derived.maxRegCount || 1)) * 100)}%`,
                          backgroundColor: getSemanticColor(reg.severity === 'CRITICAL' ? 'Critical' : reg.severity === 'HIGH' ? 'High' : 'Warning')
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
              {derived.topRegulations.length === 0 && (
                <div className="p-8 text-center text-sm text-muted-foreground">No violations found.</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 bg-surface shadow-sm border-border flex flex-col hover:-translate-y-0.5 transition-all duration-200">
          <CardHeader className="py-5 px-6 border-b border-border/50">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <div className="divide-y divide-border/50">
              {derived.recentActivity.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3 px-6 py-3.5 hover:bg-muted/30 transition-colors">
                  <div className="mt-0.5 shrink-0">
                    <div className="w-2 h-2 rounded-full" style={{
                      backgroundColor: item.type === 'error' ? getSemanticColor('Critical')
                        : item.type === 'success' ? getSemanticColor('Compliant')
                        : item.type === 'warning' ? getSemanticColor('Warning')
                        : '#2563EB'
                    }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground leading-snug truncate">{item.text}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{item.time}</p>
                  </div>
                </div>
              ))}
              {derived.recentActivity.length === 0 && (
                <div className="p-8 text-center text-sm text-muted-foreground">No recent activity.</div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* ROW 3: Compliance by Category (6col) + System Summary (6col) */}
        <Card className="lg:col-span-6 bg-surface shadow-sm border-border">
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
                  <Bar isAnimationActive={false} dataKey="total" shape={<CustomStackedBar topKey="compliant" bottomKey="nonCompliant" topColor={getSemanticColor('Compliant')} bottomColor={getSemanticColor('Non-Compliant')} />} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 text-[11px] md:text-xs font-medium text-muted-foreground mt-2 whitespace-nowrap">
                <div className="flex items-center gap-1.5"><SemanticIndicator status="Compliant" /> Compliant</div>
                <div className="flex items-center gap-1.5"><SemanticIndicator status="Non-Compliant" /> Non-Compliant</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-surface shadow-sm border-border flex flex-col hover:-translate-y-0.5 transition-all duration-200">
            <CardHeader className="py-5 px-6 border-b border-border/50">
              <CardTitle className="text-sm font-medium text-foreground flex items-center justify-between">
                Top Flagged Products
                <Link href="/compliance" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">View All <ArrowRight className="w-3 h-3" /></Link>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 p-0">
              <div className="divide-y divide-border/50">
                {derived.topViolators.map((v, idx) => (
                  <Link key={v.id} href={`/products/${v.id}`} className="flex items-center justify-between px-6 py-3.5 hover:bg-muted/30 transition-colors group">
                    <div className="flex items-center gap-3">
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

          <Card className="bg-surface shadow-sm border-border flex flex-col hover:-translate-y-0.5 transition-all duration-200">
            <CardHeader className="py-5 px-6 border-b border-border/50">
              <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" /> System Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 p-0">
              <div className="divide-y divide-border/50">
                {[
                  { label: 'Total Products', value: derived.systemStats.totalProducts, icon: <Package className="w-3.5 h-3.5" /> },
                  { label: 'Compliance Checks', value: derived.systemStats.totalChecks, icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
                  { label: 'Sales Today', value: derived.systemStats.salesToday, icon: <ShoppingCart className="w-3.5 h-3.5" /> },
                  { label: 'Pending Reviews', value: derived.systemStats.pendingReviews, icon: <Clock className="w-3.5 h-3.5" /> },
                  { label: 'Resolved', value: derived.systemStats.resolved, icon: <ShieldCheck className="w-3.5 h-3.5" /> },
                ].map((stat, idx) => (
                  <div key={idx} className="flex items-center justify-between px-6 py-3.5 hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-muted/50 flex items-center justify-center text-muted-foreground">{stat.icon}</div>
                      <span className="text-sm font-medium text-muted-foreground">{stat.label}</span>
                    </div>
                    <span className="text-[15px] font-semibold text-foreground tabular-nums">{stat.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  )
}
