"use client"

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ShoppingCart, ShieldAlert, Loader2, Sparkles } from "lucide-react"
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts'

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [productsCount, setProductsCount] = useState(0)
  const [salesCount, setSalesCount] = useState(0)
  const [complianceData, setComplianceData] = useState<any[]>([])

  useEffect(() => {
    async function fetchData() {
      try {
        const [prodRes, salesRes, compRes] = await Promise.all([
          fetch('/api/products').then(r => r.json()),
          fetch('/api/sales').then(r => r.json()),
          fetch('/api/compliance').then(r => r.json())
        ])

        if (prodRes.success) setProductsCount(prodRes.data.length)
        if (salesRes.success) setSalesCount(salesRes.data.length)
        if (compRes.success) setComplianceData(compRes.data)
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

  const compliantCount = complianceData.filter(c => c.status === 'COMPLIANT').length
  const nonCompliantCount = complianceData.filter(c => c.status === 'NON_COMPLIANT').length
  const pendingCount = complianceData.filter(c => c.status === 'PENDING').length

  const chartData = [
    { name: 'Compliant', value: compliantCount, color: '#10b981' },
    { name: 'Pending', value: pendingCount, color: '#f59e0b' },
    { name: 'Non-Compliant', value: nonCompliantCount, color: '#ef4444' }
  ]

  return (
    <div className="container mx-auto px-4 py-12 max-w-7xl space-y-12">
      <div className="flex flex-col items-center justify-center text-center space-y-4 mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary font-medium text-sm">
          <Sparkles className="w-4 h-4" /> Live MySQL Connection Active
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white via-foreground to-foreground/50">
          Intelligence Overview
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl text-balance">
          Database-driven executive summary. All metrics are aggregated in real-time.
        </p>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="glass-dark border-primary/20 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300">
          <div className="absolute -right-6 -top-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <Package className="w-40 h-40" />
          </div>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium text-muted-foreground flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-500" /> Total Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-6xl font-black mt-2">{productsCount}</div>
            <p className="text-sm text-blue-400 mt-2 font-medium">Registered Items in Catalog</p>
          </CardContent>
        </Card>

        <Card className="glass-dark border-primary/20 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300">
          <div className="absolute -right-6 -top-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <ShoppingCart className="w-40 h-40" />
          </div>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium text-muted-foreground flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-purple-500" /> Total Sales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-6xl font-black mt-2">{salesCount}</div>
            <p className="text-sm text-purple-400 mt-2 font-medium">Processed Transactions</p>
          </CardContent>
        </Card>

        <Card className="glass-dark border-primary/20 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300">
          <div className="absolute -right-6 -top-6 opacity-10 group-hover:opacity-20 transition-opacity">
            <ShieldAlert className="w-40 h-40" />
          </div>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium text-muted-foreground flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-emerald-500" /> Compliance Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-6xl font-black mt-2">{complianceData.length}</div>
            <p className="text-sm text-emerald-400 mt-2 font-medium">Active Policy Evaluations</p>
          </CardContent>
        </Card>
      </div>

      {/* COMPLIANCE CHART */}
      <Card className="glass-dark border-border shadow-2xl mt-12">
        <CardHeader className="bg-muted/10 border-b">
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-primary" /> Global Compliance Distribution
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-8 pb-4">
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                <XAxis dataKey="name" stroke="#888" tick={{ fill: '#888', fontSize: 14 }} axisLine={false} tickLine={false} />
                <YAxis stroke="#888" tick={{ fill: '#888' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip 
                  cursor={{ fill: '#ffffff10' }}
                  contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #333', borderRadius: '8px' }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={100}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
