"use client"

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Shield, Package, ShoppingCart, Activity, FileText, ArrowRight, CheckCircle2, XCircle, Clock } from "lucide-react"

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState<any[]>([])
  const [sales, setSales] = useState<any[]>([])
  const [compliance, setCompliance] = useState<any[]>([])
  const [auditLogs, setAuditLogs] = useState<any[]>([])

  useEffect(() => {
    async function fetchData() {
      try {
        const [prodRes, salesRes, compRes, auditRes] = await Promise.all([
          fetch('/api/products').then(r => r.json()),
          fetch('/api/sales').then(r => r.json()),
          fetch('/api/compliance').then(r => r.json()),
          fetch('/api/audit-log').then(r => r.json())
        ])

        if (prodRes.success) setProducts(prodRes.data)
        if (salesRes.success) setSales(salesRes.data)
        if (compRes.success) setCompliance(compRes.data)
        if (auditRes.success) setAuditLogs(auditRes.data)
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const totalSales = sales.reduce((sum, s) => sum + parseFloat(s.total_amount), 0)
  const compliantCount = compliance.filter(c => c.status === 'COMPLIANT').length
  const nonCompliantCount = compliance.filter(c => c.status === 'NON_COMPLIANT').length

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      <header className="px-6 h-20 flex items-center justify-between border-b bg-background/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <Shield className="w-8 h-8 text-primary" />
          <span className="font-bold text-xl tracking-tight hidden sm:block">ComplyAI Dashboard</span>
        </div>
        <div className="flex gap-4">
          <Link href="/scanner">
            <Button className="rounded-full shadow-lg hover:shadow-primary/20 transition-all font-semibold px-6">
              New Scan <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-7xl space-y-8">
        
        {/* Simple Dashboard KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="glass-dark border-primary/20 hover:border-primary/50 transition-colors">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Package className="w-4 h-4 text-blue-500" /> Total Products
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold">{products.length}</div>
            </CardContent>
          </Card>

          <Card className="glass-dark border-primary/20 hover:border-primary/50 transition-colors">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-emerald-500" /> Total Revenue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold">${totalSales.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
              <p className="text-xs text-muted-foreground mt-1">{sales.length} transactions</p>
            </CardContent>
          </Card>

          <Card className="glass-dark border-emerald-500/20 hover:border-emerald-500/50 transition-colors">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Compliant Checks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-emerald-500">{compliantCount}</div>
            </CardContent>
          </Card>

          <Card className="glass-dark border-rose-500/20 hover:border-rose-500/50 transition-colors">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-500" /> Violations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-rose-500">{nonCompliantCount}</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Products List */}
          <Card className="glass-dark border-border h-[400px] flex flex-col">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="flex items-center gap-2"><Package className="w-5 h-5"/> Product Catalog</CardTitle>
            </CardHeader>
            <CardContent className="overflow-y-auto p-0 flex-1">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/30 text-muted-foreground text-xs uppercase sticky top-0 backdrop-blur-md">
                  <tr>
                    <th className="px-4 py-3">Product Name</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Times Sold</th>
                    <th className="px-4 py-3">Applicable Regions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.map(p => (
                    <tr key={p.product_id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{p.product_name}</td>
                      <td className="px-4 py-3">${parseFloat(p.price).toFixed(2)}</td>
                      <td className="px-4 py-3">{p.times_sold}</td>
                      <td className="px-4 py-3 text-muted-foreground truncate max-w-[150px]">{p.applicable_regions || '-'}</td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr><td colSpan={4} className="text-center py-8 text-muted-foreground">No products found.</td></tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Compliance Status */}
          <Card className="glass-dark border-border h-[400px] flex flex-col">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="flex items-center gap-2"><Shield className="w-5 h-5"/> Global Compliance Status</CardTitle>
            </CardHeader>
            <CardContent className="overflow-y-auto p-0 flex-1">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/30 text-muted-foreground text-xs uppercase sticky top-0 backdrop-blur-md">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Regulation</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {compliance.map(c => (
                    <tr key={c.compliance_id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{c.product_name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{c.regulation_name}</td>
                      <td className="px-4 py-3">
                        <Badge variant={c.status === 'COMPLIANT' ? 'default' : c.status === 'NON_COMPLIANT' ? 'destructive' : 'outline'} className={c.status === 'COMPLIANT' ? 'bg-emerald-500/20 text-emerald-500 hover:bg-emerald-500/30' : ''}>
                          {c.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {compliance.length === 0 && (
                    <tr><td colSpan={3} className="text-center py-8 text-muted-foreground">No compliance records found.</td></tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Sales Data */}
          <Card className="glass-dark border-border h-[400px] flex flex-col">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="flex items-center gap-2"><ShoppingCart className="w-5 h-5"/> Sales Ledger</CardTitle>
            </CardHeader>
            <CardContent className="overflow-y-auto p-0 flex-1">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/30 text-muted-foreground text-xs uppercase sticky top-0 backdrop-blur-md">
                  <tr>
                    <th className="px-4 py-3">Sale ID</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Region</th>
                    <th className="px-4 py-3">Products</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sales.map(s => (
                    <tr key={s.sale_id} className="hover:bg-muted/20">
                      <td className="px-4 py-3">#{s.sale_id}</td>
                      <td className="px-4 py-3 font-bold text-emerald-500">${parseFloat(s.total_amount).toFixed(2)}</td>
                      <td className="px-4 py-3">{s.sale_region}</td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">{s.products_sold}</td>
                    </tr>
                  ))}
                  {sales.length === 0 && (
                    <tr><td colSpan={4} className="text-center py-8 text-muted-foreground">No sales found.</td></tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Audit Logs */}
          <Card className="glass-dark border-border h-[400px] flex flex-col">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="flex items-center gap-2"><Activity className="w-5 h-5"/> Trigger Audit Logs</CardTitle>
            </CardHeader>
            <CardContent className="overflow-y-auto p-0 flex-1 bg-black/60 font-mono text-xs">
              <div className="p-4 space-y-3">
                {auditLogs.map(log => (
                  <div key={log.log_id} className="flex gap-4 border-l-2 pl-3 py-1 border-primary/40 hover:bg-white/5">
                    <div className="w-24 shrink-0 text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(log.action_timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}
                    </div>
                    <div className="flex-1">
                      <span className="text-primary font-bold">[{log.action_type}]</span> {log.table_name} #{log.record_id}
                      <p className="text-muted-foreground mt-1">{log.details}</p>
                    </div>
                  </div>
                ))}
                {auditLogs.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">No audit logs available.</div>
                )}
              </div>
            </CardContent>
          </Card>

        </div>
      </main>
    </div>
  )
}
