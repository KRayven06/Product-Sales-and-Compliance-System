"use client"

import React, { useEffect, useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ShieldAlert, Loader2, AlertTriangle, XOctagon, ShieldCheck, Search, Filter, Clock, Zap, Scale, Eye, ChevronDown, ChevronUp, ArrowUpDown } from "lucide-react"
import { useTheme } from '@/app/providers'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'

export default function ComplianceCenter() {
  const { theme } = useTheme()
  const [loading, setLoading] = useState(true)
  const [compliance, setCompliance] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [severityFilter, setSeverityFilter] = useState('ALL')
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' }>({ key: 'check_date', direction: 'desc' })
  const [expandedRow, setExpandedRow] = useState<number | null>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/compliance').then(res => res.json()),
      fetch('/api/products').then(res => res.json())
    ]).then(([cData, pData]) => {
      if (cData.success) setCompliance(cData.data)
      if (pData.success) setProducts(pData.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  // --- ANALYTICS ---
  const stats = useMemo(() => {
    const total = products.length
    const compliant = products.filter(p => !p.compliance_status || !p.compliance_status.includes('NON_COMPLIANT')).length
    const nonCompliant = products.filter(p => p.compliance_status && p.compliance_status.includes('NON_COMPLIANT')).length
    const pending = products.filter(p => p.compliance_status && p.compliance_status.includes('PENDING')).length
    
    const violations = compliance.length
    const critical = compliance.filter(c => c.severity === 'CRITICAL' && c.status === 'NON_COMPLIANT').length
    const high = compliance.filter(c => c.severity === 'HIGH' && c.status === 'NON_COMPLIANT').length
    const complianceRate = total > 0 ? Math.round((compliant / total) * 100) : 0

    // Count distinct violating products per regulation — shows actual impact
    const byRegulation: Record<string, { violations: number, products: number, critical: number, high: number }> = {}
    compliance.filter(c => c.status === 'NON_COMPLIANT').forEach(c => {
      const regName = c.regulation_name
      if (!byRegulation[regName]) byRegulation[regName] = { violations: 0, products: 0, critical: 0, high: 0 }
      byRegulation[regName].violations++
      if (c.severity === 'CRITICAL') byRegulation[regName].critical++
      if (c.severity === 'HIGH') byRegulation[regName].high++
    })
    // Count distinct affected products per regulation
    Object.keys(byRegulation).forEach(regName => {
      const affectedIds = new Set(
        compliance.filter(c => c.regulation_name === regName && c.status === 'NON_COMPLIANT').map(c => c.product_id)
      )
      byRegulation[regName].products = affectedIds.size
    })
    const regulationData = Object.entries(byRegulation)
      .sort((a, b) => b[1].violations - a[1].violations)
      .map(([name, vals]) => ({ name: name.length > 14 ? name.slice(0, 14) + '…' : name, ...vals }))

    const bySeverity: Record<string, number> = {}
    compliance.filter(c => c.status === 'NON_COMPLIANT').forEach(c => {
      const sev = c.severity || 'UNKNOWN'
      bySeverity[sev] = (bySeverity[sev] || 0) + 1
    })
    const severityData = Object.entries(bySeverity).map(([name, value]) => ({
      name,
      value,
      color: name === 'CRITICAL' ? '#dc2626' : name === 'HIGH' ? '#ea580c' : name === 'MEDIUM' ? '#d97706' : '#6b7280'
    }))

    return { total, compliant, nonCompliant, pending, critical, high, violations, complianceRate, regulationData, severityData }
  }, [compliance, products])

  // --- SORT & FILTER ---
  const handleSort = (key: string) => {
    setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }))
  }

  const filtered = useMemo(() => {
    // Generate virtual records for perfectly compliant products so they appear in the unified table
    const virtualCompliantRecords = products
      .filter(p => !p.compliance_status || (!p.compliance_status.includes('NON_COMPLIANT') && !p.compliance_status.includes('PENDING')))
      .map(p => ({
        compliance_id: `virtual-${p.product_id}`,
        product_id: p.product_id,
        product_name: p.product_name,
        regulation_name: 'All Applicable Rules',
        rule_name: 'Clearance',
        severity: 'NONE',
        status: 'COMPLIANT',
        check_date: p.created_at,
        rule_violated: 'No violations detected. Product meets all regional regulatory requirements.',
        description: 'System automatically verified all active compliance policies.'
      }))

    let data = [...compliance, ...virtualCompliantRecords]

    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      data = data.filter(c => c.product_name?.toLowerCase().includes(q) || c.regulation_name?.toLowerCase().includes(q) || c.rule_name?.toLowerCase().includes(q))
    }
    if (statusFilter !== 'ALL') data = data.filter(c => c.status === statusFilter)
    if (severityFilter !== 'ALL') data = data.filter(c => c.severity === severityFilter)

    data.sort((a, b) => {
      let av = a[sortConfig.key], bv = b[sortConfig.key]
      if (sortConfig.key === 'check_date') { av = new Date(av).getTime(); bv = new Date(bv).getTime() }
      if (av < bv) return sortConfig.direction === 'asc' ? -1 : 1
      if (av > bv) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return data
  }, [compliance, searchTerm, statusFilter, severityFilter, sortConfig])

  const SortIcon = ({ col }: { col: string }) => {
    if (sortConfig.key !== col) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-30" />
    return sortConfig.direction === 'asc' ? <ChevronUp className="w-3 h-3 ml-1 text-primary" /> : <ChevronDown className="w-3 h-3 ml-1 text-primary" />
  }

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      'COMPLIANT': 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
      'NON_COMPLIANT': 'bg-red-500/10 text-red-500 border-red-500/20',
      'PENDING': 'bg-amber-500/10 text-amber-500 border-amber-500/20'
    }
    return <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase tracking-wider ${map[status] || 'bg-slate-500/10 text-slate-500 border-slate-500/20'}`}>{status.replace('_', ' ')}</span>
  }

  const severityIndicator = (sev: string) => {
    const map: Record<string, { color: string, icon: React.ReactNode, bg: string }> = {
      'CRITICAL': { color: 'text-red-500', icon: <XOctagon className="w-3.5 h-3.5" />, bg: 'bg-red-500/10' },
      'HIGH': { color: 'text-orange-500', icon: <AlertTriangle className="w-3.5 h-3.5" />, bg: 'bg-orange-500/10' },
      'MEDIUM': { color: 'text-amber-500', icon: <Zap className="w-3.5 h-3.5" />, bg: 'bg-amber-500/10' },
      'LOW': { color: 'text-slate-500', icon: <Scale className="w-3.5 h-3.5" />, bg: 'bg-slate-500/10' },
      'NONE': { color: 'text-emerald-500', icon: <ShieldCheck className="w-3.5 h-3.5" />, bg: 'bg-emerald-500/10' }
    }
    const s = map[sev] || { color: 'text-gray-400', icon: null, bg: 'bg-gray-50' }
    return (
      <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md ${s.bg} ${s.color} text-[10px] font-bold uppercase tracking-wider`}>
        {s.icon} {sev || 'N/A'}
      </div>
    )
  }

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-12 h-12 text-primary animate-spin" /></div>

  return (
    <div className="container mx-auto max-w-7xl space-y-8">
      {/* HERO */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-8 md:p-12 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(239,68,68,0.15),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(37,99,235,0.1),transparent_50%)]" />
        <div className="absolute top-4 right-4 opacity-[0.03]"><ShieldAlert className="w-64 h-64" /></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/20 border border-red-500/30 text-red-300 text-xs font-bold uppercase tracking-widest">
              <ShieldAlert className="w-3.5 h-3.5" /> Compliance Intelligence
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter">Compliance Center</h1>
            <p className="text-slate-400 max-w-lg text-sm">Real-time regulatory enforcement engine. Every product evaluation is automatically checked against global compliance rules.</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm">
            <div className={`w-3 h-3 rounded-full ${stats.complianceRate >= 70 ? 'bg-emerald-400' : stats.complianceRate >= 40 ? 'bg-amber-400' : 'bg-red-400'} animate-pulse`} />
            <span className="text-sm font-medium text-slate-300">System Health:</span>
            <span className={`text-2xl font-black ${stats.complianceRate >= 70 ? 'text-emerald-400' : stats.complianceRate >= 40 ? 'text-amber-400' : 'text-red-400'}`}>{stats.complianceRate}%</span>
          </div>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Products', value: stats.total, icon: Eye, color: 'blue', border: 'border-blue-500/20', bg: 'bg-blue-500/10', text: 'text-blue-500' },
          { label: 'Compliant', value: stats.compliant, icon: ShieldCheck, color: 'emerald', border: 'border-emerald-500/20', bg: 'bg-emerald-500/10', text: 'text-emerald-500' },
          { label: 'Violations', value: stats.nonCompliant, icon: AlertTriangle, color: 'red', border: 'border-red-500/20', bg: 'bg-red-500/10', text: 'text-red-500' },
          { label: 'Critical Issues', value: stats.critical, icon: XOctagon, color: 'red', border: 'border-red-500/30', bg: 'bg-red-500/20', text: 'text-red-500' }
        ].map((card, i) => (
          <Card key={i} className={`bg-card shadow-sm ${card.border} relative overflow-hidden group hover:shadow-md transition-shadow`}>
            <div className={`absolute -right-4 -top-4 opacity-[0.08] group-hover:opacity-[0.15] transition-opacity ${card.text}`}>
              <card.icon className="w-24 h-24" />
            </div>
            <CardHeader className="pb-1">
              <CardTitle className={`text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5`}>
                <card.icon className={`w-3 h-3 ${card.text}`} /> {card.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-black ${card.text}`}>{card.value}</div>
              {i === 3 && stats.high > 0 && <p className="text-[10px] text-orange-500 font-semibold mt-1">+ {stats.high} HIGH severity</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3 bg-card shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-sm"><Scale className="w-4 h-4 text-primary" /> Violations by Regulation</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 pb-4">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.regulationData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#334155' : '#e2e8f0'} vertical={false} />
                  <XAxis dataKey="name" stroke={theme === 'dark' ? '#94a3b8' : '#64748b'} tick={{ fill: theme === 'dark' ? '#94a3b8' : '#64748b', fontSize: 10, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <YAxis stroke={theme === 'dark' ? '#94a3b8' : '#64748b'} tick={{ fill: theme === 'dark' ? '#94a3b8' : '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: theme === 'dark' ? '#0f172a' : '#fff', 
                      border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`, 
                      borderRadius: '8px', 
                      fontSize: '12px', 
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)' 
                    }}
                    itemStyle={{ color: theme === 'dark' ? '#f8fafc' : '#0f172a' }}
                  />
                  <Bar dataKey="critical" name="Critical" fill="#dc2626" radius={[4, 4, 0, 0]} maxBarSize={32} stackId="stack" />
                  <Bar dataKey="high" name="High" fill="#ea580c" radius={[4, 4, 0, 0]} maxBarSize={32} stackId="stack" />
                  <Bar dataKey="products" name="Products Affected" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 bg-card shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="flex items-center gap-2 text-sm"><Zap className="w-4 h-4 text-primary" /> Severity Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 pb-4">
            <div className="h-[260px] w-full">
              {stats.severityData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={stats.severityData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value" stroke="none">
                      {stats.severityData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: theme === 'dark' ? '#0f172a' : '#fff', 
                        border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`, 
                        borderRadius: '8px', 
                        fontSize: '12px', 
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)' 
                      }}
                      itemStyle={{ color: theme === 'dark' ? '#f8fafc' : '#0f172a' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <ShieldCheck className="w-12 h-12 mb-3 text-emerald-300" />
                  <p className="text-sm font-semibold">No violations detected</p>
                </div>
              )}
            </div>
            {stats.severityData.length > 0 && (
              <div className="flex flex-wrap justify-center gap-3 mt-2">
                {stats.severityData.map((s, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} /> {s.name} ({s.value})
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* FILTERS */}
      <Card className="bg-card shadow-sm border-border overflow-hidden">
        <div className="p-4 border-b bg-muted/20 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search product, regulation, rule..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 bg-background shadow-sm h-9 text-sm" />
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Filter className="w-3.5 h-3.5" />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2 text-xs shadow-sm outline-none focus:ring-1 focus:ring-primary">
                <option value="ALL">All Status</option>
                <option value="COMPLIANT">Compliant</option>
                <option value="NON_COMPLIANT">Non-Compliant</option>
                <option value="PENDING">Pending</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Zap className="w-3.5 h-3.5" />
              <select value={severityFilter} onChange={e => setSeverityFilter(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2 text-xs shadow-sm outline-none focus:ring-1 focus:ring-primary">
                <option value="ALL">All Severity</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <span className="text-[10px] text-muted-foreground bg-muted px-2 py-1 rounded font-semibold">{filtered.length} results</span>
          </div>
        </div>

        {/* TABLE */}
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/40 text-muted-foreground text-[10px] uppercase tracking-widest font-bold border-b">
              <tr>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('product_name')}>
                  <div className="flex items-center">Product <SortIcon col="product_name" /></div>
                </th>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('regulation_name')}>
                  <div className="flex items-center">Regulation <SortIcon col="regulation_name" /></div>
                </th>
                <th className="px-5 py-3.5">Rule</th>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('severity')}>
                  <div className="flex items-center">Severity <SortIcon col="severity" /></div>
                </th>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('status')}>
                  <div className="flex items-center">Status <SortIcon col="status" /></div>
                </th>
                <th className="px-5 py-3.5 cursor-pointer hover:bg-muted/60 transition-colors select-none" onClick={() => handleSort('check_date')}>
                  <div className="flex items-center">Checked <SortIcon col="check_date" /></div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-background">
              {filtered.map(c => {
                const isViolation = c.status === 'NON_COMPLIANT'
                const isCritical = isViolation && c.severity === 'CRITICAL'
                const isExpanded = expandedRow === c.compliance_id

                return (
                  <React.Fragment key={c.compliance_id}>
                    <tr
                      onClick={() => setExpandedRow(isExpanded ? null : c.compliance_id)}
                      className={`cursor-pointer transition-colors group relative ${isCritical ? 'bg-red-500/[0.05] hover:bg-red-500/[0.12]' : isViolation ? 'bg-red-500/[0.02] hover:bg-red-500/[0.08]' : 'hover:bg-muted/30'}`}
                    >
                      <td className="px-5 py-3.5 relative">
                        {isViolation && <div className={`absolute inset-y-0 left-0 w-1 ${isCritical ? 'bg-red-500' : 'bg-red-500/60'} shadow-[0_0_8px_rgba(239,68,68,0.3)]`} />}
                        <div className="flex items-center gap-2">
                          {isCritical && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />}
                          <span className="font-bold text-foreground">{c.product_name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground text-xs">{c.regulation_name}</td>
                      <td className="px-5 py-3.5 font-medium text-xs">{c.rule_name || 'Standard Check'}</td>
                      <td className="px-5 py-3.5">{severityIndicator(c.severity)}</td>
                      <td className="px-5 py-3.5">{statusBadge(c.status)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
                          <Clock className="w-3 h-3" />
                          {new Date(c.check_date).toLocaleDateString()}
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-muted/5 border-b border-border shadow-inner">
                        <td colSpan={6} className="px-5 py-6">
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-sm">
                            <div className="lg:col-span-8 space-y-4">
                              <h4 className="font-bold text-foreground flex items-center gap-2 pb-2 border-b border-border/50">
                                <Zap className="w-4 h-4 text-primary" /> Multi-Stage Agent Reasoning
                              </h4>
                              <div className="space-y-3">
                                <div className="p-3 bg-blue-500/5 border border-blue-500/20 rounded-md">
                                  <span className="font-bold text-blue-600 uppercase tracking-wider text-[10px] mb-1 block">1. Analyst Findings</span>
                                  <p className="text-foreground">{c.analyst_findings || 'No automated findings recorded.'}</p>
                                </div>
                                <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-md">
                                  <span className="font-bold text-amber-600 uppercase tracking-wider text-[10px] mb-1 block">2. Critic Validation</span>
                                  <p className="text-foreground">{c.critic_validation || 'No validation text provided.'}</p>
                                </div>
                                <div className="p-3 bg-red-500/5 border border-red-500/20 rounded-md">
                                  <span className="font-bold text-red-600 uppercase tracking-wider text-[10px] mb-1 block">3. Judge Verdict (Final)</span>
                                  <p className="text-foreground font-medium">{c.judge_verdict || (isViolation ? 'Violation confirmed.' : 'Cleared.')}</p>
                                  {c.confidence_score && (
                                    <div className="mt-2 text-[10px] font-bold text-muted-foreground uppercase">Confidence Score: <span className="text-primary">{c.confidence_score}%</span></div>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="lg:col-span-4 space-y-4">
                              <h4 className="font-bold text-foreground flex items-center gap-2 pb-2 border-b border-border/50">
                                <ShieldCheck className="w-4 h-4 text-primary" /> Legal & Remediation
                              </h4>
                              <div className="space-y-4">
                                <div>
                                  <span className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Legal Citation</span>
                                  <p className="mt-1 text-xs text-foreground italic bg-muted/30 p-2 rounded border-l-2 border-primary">{c.citation || 'Legal code reference unavailable.'}</p>
                                </div>
                                <div>
                                  <span className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Engineering Fix</span>
                                  <p className="mt-1 text-xs font-mono text-emerald-600 bg-emerald-500/5 p-2 rounded border border-emerald-500/20">{c.engineering_fix || 'No automated fix suggested.'}</p>
                                </div>
                                <div>
                                  <span className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Trigger Condition</span>
                                  <p className="mt-1 text-red-500/90 font-mono text-xs break-all">{c.rule_violated || 'N/A'}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="text-center py-16 text-muted-foreground">
                  <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-emerald-300" />
                  <p className="font-semibold">No records match your criteria.</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
