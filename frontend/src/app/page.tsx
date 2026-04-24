"use client"

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ShieldCheck, ShieldAlert, Loader2, Sparkles, Percent, Bell, History, DollarSign, Activity } from "lucide-react"
import { useTheme } from '@/app/providers'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, PieChart, Pie, LineChart, Line, AreaChart, Area } from 'recharts'

export default function Dashboard() {
  const { theme } = useTheme()
  const [loading, setLoading] = useState(true)
  const [analytics, setAnalytics] = useState<any>({
    totalProducts: 0,
    totalSales: 0,
    compliant: 0,
    nonCompliant: 0,
    pending: 0,
    compliancePercentage: 0,
    salesOverTime: []
  })
  const [recentCompliance, setRecentCompliance] = useState<any[]>([])

  useEffect(() => {
    async function fetchData() {
      try {
        const [analyticsRes, complianceRes] = await Promise.all([
          fetch('/api/analytics').then(r => r.json()),
          fetch('/api/compliance').then(r => r.json())
        ])

        if (analyticsRes.success) setAnalytics(analyticsRes.data)
        if (complianceRes.success) setRecentCompliance(complianceRes.data.slice(0, 5))
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    )
  }

  const chartData = [
    { name: 'Compliant', value: analytics.compliant, color: '#10b981' },
    { name: 'Pending', value: analytics.pending, color: '#f59e0b' },
    { name: 'Non-Compliant', value: analytics.nonCompliant, color: '#ef4444' }
  ]

  return (
    <div className="container mx-auto max-w-7xl space-y-12 py-4">
      <div className="flex flex-col items-center justify-center text-center space-y-4 mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary font-medium text-sm">
          <Sparkles className="w-4 h-4" /> SQL Aggregation (GROUP BY) Active
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-primary via-primary/80 to-foreground/80">
          Intelligence Hub
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl text-balance">
          Database-driven executive summary with real-time compliance tracking.
        </p>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-card shadow-lg border-blue-500/20 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300">
          <div className="absolute -right-6 -top-6 opacity-10 group-hover:opacity-20 transition-opacity text-blue-500">
            <Package className="w-32 h-32" />
          </div>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <Package className="w-3.5 h-3.5 text-blue-500" /> Total Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-blue-500">{analytics.totalProducts}</div>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-lg border-purple-500/20 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300">
          <div className="absolute -right-6 -top-6 opacity-10 group-hover:opacity-20 transition-opacity text-purple-500">
            <DollarSign className="w-32 h-32" />
          </div>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <DollarSign className="w-3.5 h-3.5 text-purple-500" /> Total Sales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-purple-500">{analytics.totalSales}</div>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-lg border-emerald-500/20 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300">
          <div className="absolute -right-6 -top-6 opacity-10 group-hover:opacity-20 transition-opacity text-emerald-500">
            <ShieldCheck className="w-32 h-32" />
          </div>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Compliant
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-emerald-500">{analytics.compliant}</div>
          </CardContent>
        </Card>

        <Card className="bg-card shadow-lg border-red-500/20 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300">
          <div className="absolute -right-6 -top-6 opacity-10 group-hover:opacity-20 transition-opacity text-red-500">
            <ShieldAlert className="w-32 h-32" />
          </div>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <ShieldAlert className="w-3.5 h-3.5 text-red-500" /> Non-Compliant
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-red-500">{analytics.nonCompliant}</div>
          </CardContent>
        </Card>
      </div>

      {/* CHARTS ROW 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* BAR CHART */}
        <Card className="bg-card shadow-lg border-border shadow-2xl overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="w-4 h-4 text-primary" /> Compliance Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-8 pb-4 flex-1">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#334155' : '#e2e8f0'} vertical={false} />
                  <XAxis dataKey="name" stroke={theme === 'dark' ? '#94a3b8' : '#64748b'} tick={{ fill: theme === 'dark' ? '#94a3b8' : '#64748b', fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} />
                  <YAxis stroke={theme === 'dark' ? '#94a3b8' : '#64748b'} tick={{ fill: theme === 'dark' ? '#94a3b8' : '#64748b', fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip 
                    cursor={{ fill: theme === 'dark' ? '#1e293b' : '#f1f5f9' }}
                    contentStyle={{ 
                      backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', 
                      border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`, 
                      borderRadius: '8px', 
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' 
                    }}
                    itemStyle={{ color: theme === 'dark' ? '#f8fafc' : '#0f172a' }}
                  />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={60}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* PIE CHART */}
        <Card className="bg-card shadow-lg border-border shadow-2xl overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Percent className="w-4 h-4 text-primary" /> Compliant vs Non-Compliant
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-8 pb-4 flex-1">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Compliant', value: analytics.compliant, color: '#10b981' },
                      { name: 'Non-Compliant', value: analytics.nonCompliant, color: '#ef4444' }
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {[
                      { name: 'Compliant', value: analytics.compliant, color: '#10b981' },
                      { name: 'Non-Compliant', value: analytics.nonCompliant, color: '#ef4444' }
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', 
                      border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`, 
                      borderRadius: '8px', 
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' 
                    }}
                    itemStyle={{ color: theme === 'dark' ? '#f8fafc' : '#0f172a' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CHARTS ROW 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LINE CHART */}
        <Card className="lg:col-span-2 bg-card shadow-lg border-border shadow-2xl overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <DollarSign className="w-4 h-4 text-primary" /> Sales Over Time
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-8 pb-4 flex-1">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.salesOverTime.map((s: any) => ({
                  date: new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                  amount: parseFloat(s.amount)
                }))} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#334155' : '#e2e8f0'} vertical={false} />
                  <XAxis dataKey="date" stroke={theme === 'dark' ? '#94a3b8' : '#64748b'} tick={{ fill: theme === 'dark' ? '#94a3b8' : '#64748b', fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} />
                  <YAxis stroke={theme === 'dark' ? '#94a3b8' : '#64748b'} tick={{ fill: theme === 'dark' ? '#94a3b8' : '#64748b', fontSize: 12, fontWeight: 500 }} axisLine={false} tickLine={false} tickFormatter={(val) => `$${val}`} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', 
                      border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`, 
                      borderRadius: '8px', 
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' 
                    }}
                    itemStyle={{ color: theme === 'dark' ? '#f8fafc' : '#0f172a' }}
                    formatter={(value: any) => [`$${value}`, 'Revenue']}
                  />
                  <Area type="monotone" dataKey="amount" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* RECENT ALERTS */}
        <Card className="lg:col-span-1 bg-card shadow-lg border-border shadow-2xl flex flex-col h-full">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="w-4 h-4 text-primary" /> Live Compliance Feed
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0 overflow-y-auto">
            <div className="divide-y divide-border">
              {recentCompliance.map((item, idx) => (
                <div key={idx} className="p-4 hover:bg-muted/10 transition-colors space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground truncate max-w-[140px]">{item.product_name}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold border ${
                      item.status === 'COMPLIANT' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                      item.status === 'NON_COMPLIANT' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                      'bg-amber-500/10 text-amber-500 border-amber-500/20'
                    }`}>
                      {item.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground line-clamp-1">{item.regulation_name}</div>
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/60">
                    <History className="w-3 h-3" />
                    {new Date(item.check_date).toLocaleTimeString()}
                  </div>
                </div>
              ))}
              {recentCompliance.length === 0 && (
                <div className="p-8 text-center text-sm text-muted-foreground">No recent activity detected.</div>
              )}
            </div>
          </CardContent>
          <div className="p-4 border-t border-border mt-auto">
            <Link href="/compliance" className="text-xs text-primary hover:underline flex items-center justify-center gap-1 font-medium">
              View All Evaluations →
            </Link>
          </div>
        </Card>
      </div>
    </div>
  )
}
