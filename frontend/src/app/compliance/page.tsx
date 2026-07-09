"use client"

import React, { useEffect, useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { SearchInput } from "@/components/ui/search-input"
import { ShieldAlert, AlertTriangle, XOctagon, ShieldCheck, Search, Filter, Clock, Zap, Scale, Eye, ChevronDown, ChevronUp, ArrowUpDown } from "lucide-react"
import { useTheme } from '@/app/providers'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StatusBadge } from '@/components/Badges'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import { SemanticIndicator, getSemanticColor } from '@/components/ui/semantic-indicator'
import { CustomStackedBar } from '@/components/ui/custom-stacked-bar'

export default function ComplianceCenter() {
  const { theme } = useTheme()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [compliance, setCompliance] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [summary, setSummary] = useState<any>(null)
  
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [severityFilter, setSeverityFilter] = useState('ALL')
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' }>({ key: 'critical', direction: 'desc' })
  const [expandedRow, setExpandedRow] = useState<number | null>(null)

  const [debouncedSearch, setDebouncedSearch] = useState(searchTerm)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 500)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const fetchData = () => {
    setLoading(true)
    setError(null)
    const params = new URLSearchParams()
    if (statusFilter !== 'ALL') params.append('status', statusFilter)
    if (severityFilter !== 'ALL') params.append('severity', severityFilter)
    if (debouncedSearch) params.append('search', debouncedSearch)

    Promise.all([
      fetch(`/api/compliance?${params.toString()}`).then(res => res.json()),
      fetch('/api/dashboard-summary').then(res => res.json()),
      fetch('/api/products').then(res => res.json())
    ]).then(([cData, sData, pData]) => {
      if (cData.success) setCompliance(cData.data)
      if (sData.success) setSummary(sData.data)
      if (pData.success) setProducts(pData.data)
      setLoading(false)
    }).catch(err => {
      setError(err.message || 'Failed to load compliance records')
      setLoading(false)
    })
  }

  useEffect(() => {
    fetchData()
  }, [statusFilter, severityFilter, debouncedSearch])

  // --- ANALYTICS ---
  const stats = useMemo(() => {
    if (!summary) return { total: 0, compliant: 0, nonCompliant: 0, pending: 0, critical: 0, high: 0, violations: 0, complianceRate: 0, regulationData: [], severityData: [] }

    const total = summary.total_products
    const compliant = summary.compliant
    const nonCompliant = summary.non_compliant
    const pending = summary.pending
    
    const violations = summary.violations
    const critical = compliance.filter(c => c.severity === 'CRITICAL' && c.status === 'NON_COMPLIANT').length
    const high = compliance.filter(c => c.severity === 'HIGH' && c.status === 'NON_COMPLIANT').length
    const complianceRate = total > 0 ? Math.round((compliant / total) * 100) : 0

    const byRegulation: Record<string, { violations: number, products: number, critical: number, high: number }> = {}
    compliance.filter(c => c.status === 'NON_COMPLIANT').forEach(c => {
      const regName = c.regulation_name
      if (!byRegulation[regName]) byRegulation[regName] = { violations: 0, products: 0, critical: 0, high: 0 }
      byRegulation[regName].violations++
      if (c.severity === 'CRITICAL') byRegulation[regName].critical++
      if (c.severity === 'HIGH') byRegulation[regName].high++
    })
    Object.keys(byRegulation).forEach(regName => {
      const affectedIds = new Set(
        compliance.filter(c => c.regulation_name === regName && c.status === 'NON_COMPLIANT').map(c => c.product_id)
      )
      byRegulation[regName].products = affectedIds.size
    })
    const regulationData = Object.entries(byRegulation)
      .sort((a, b) => b[1].violations - a[1].violations)
      .map(([name, vals]) => ({ name: name.split(' ')[0], fullName: name, ...vals, total: vals.critical + vals.high }))

    const bySeverity: Record<string, number> = {}
    compliance.filter(c => c.status === 'NON_COMPLIANT').forEach(c => {
      const sev = c.severity || 'UNKNOWN'
      bySeverity[sev] = (bySeverity[sev] || 0) + 1
    })
    const severityData = Object.entries(bySeverity).map(([name, value]) => ({
      name,
      value,
      color: name === 'CRITICAL' ? '#DC2626' : name === 'HIGH' ? '#EA580C' : name === 'MEDIUM' ? '#D97706' : '#6B7280'
    }))

    return { total, compliant, nonCompliant, pending, critical, high, violations, complianceRate, regulationData, severityData }
  }, [compliance, summary])

  // --- SORT & FILTER ---
  const handleSort = (key: string) => {
    setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }))
  }

  const groupedProducts = useMemo(() => {
    const groups: Record<number, any> = {}
    compliance.forEach(c => {
      if (!groups[c.product_id]) {
        groups[c.product_id] = {
          product_id: c.product_id,
          product_name: c.product_name,
          status: c.status,
          check_date: c.check_date,
          rules: [],
          critical_count: 0,
          high_count: 0
        }
      }
      if (c.compliance_id && !String(c.compliance_id).startsWith('virtual-') && c.status === 'NON_COMPLIANT') {
        groups[c.product_id].rules.push(c)
        if (c.severity === 'CRITICAL') groups[c.product_id].critical_count++
        if (c.severity === 'HIGH') groups[c.product_id].high_count++
      }
    })
    
    let result = Object.values(groups)
    
    result.forEach(p => {
       p.rules.sort((a: any, b: any) => {
         const sevVal = (s: string) => s === 'CRITICAL' ? 4 : s === 'HIGH' ? 3 : s === 'MEDIUM' ? 2 : 1;
         return sevVal(b.severity) - sevVal(a.severity);
       });
    });

    result.sort((a, b) => {
      if (sortConfig.key === 'critical') {
        return b.critical_count - a.critical_count || b.high_count - a.high_count || new Date(b.check_date).getTime() - new Date(a.check_date).getTime()
      }
      let av = a[sortConfig.key], bv = b[sortConfig.key]
      if (sortConfig.key === 'check_date') { av = new Date(av).getTime(); bv = new Date(bv).getTime() }
      if (av < bv) return sortConfig.direction === 'asc' ? -1 : 1
      if (av > bv) return sortConfig.direction === 'asc' ? 1 : -1
      return 0
    })
    return result
  }, [compliance, sortConfig])



  if (error) return (
    <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
      <ShieldAlert className="w-10 h-10 text-destructive" />
      <h2 className="text-xl font-semibold">Failed to Load Compliance Records</h2>
      <p className="text-muted-foreground">{error}</p>
      <button onClick={() => fetchData()} className="px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium text-sm">Retry</button>
    </div>
  )

  const axisColor = theme === 'dark' ? '#A1A1AA' : '#64748B'
  const axisLineColor = theme === 'dark' ? '#A1A1AA' : '#CBD5E1'
  const gridColor = theme === 'dark' ? '#2A2A30' : '#E2E8F0'
  const plotBg = theme === 'dark' ? 'bg-transparent' : 'bg-[#FCFCFD]'

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      let renderPayload = payload;
      if (payload.length === 1 && payload[0].dataKey === 'total') {
        const p = payload[0].payload;
        if (p.fullName) label = p.fullName;
        renderPayload = [
          { name: 'Critical', value: p.critical, color: getSemanticColor('Critical') },
          { name: 'High', value: p.high, color: getSemanticColor('High') },
        ];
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
                 <span className="font-semibold text-foreground">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>
      )
    }
    return null
  }

  return (
    <div className="container mx-auto max-w-7xl space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Compliance Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">Monitor product compliance, violations and regulatory status</p>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Products', value: stats.total, icon: <Eye className="w-4 h-4 text-muted-foreground" /> },
          { label: 'Compliant', value: stats.compliant, icon: <ShieldCheck className="w-4 h-4 text-success" /> },
          { label: 'Violations', value: stats.nonCompliant, icon: <AlertTriangle className="w-4 h-4 text-destructive" />, valColor: 'text-destructive' },
          { label: 'Critical Issues', value: stats.critical, icon: <XOctagon className="w-4 h-4 text-destructive" />, valColor: 'text-destructive', sub: stats.high > 0 ? `+ ${stats.high} high severity` : null }
        ].map((stat, i) => (
          <Card key={i} className="bg-surface shadow-sm border-border overflow-hidden hover:-translate-y-0.5 transition-transform duration-200">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                <div className="flex items-baseline gap-2">
                  <p className={`text-xl font-semibold mt-1 ${stat.valColor || 'text-foreground'}`}>{stat.value}</p>
                  {stat.sub && <span className="text-[10px] text-muted-foreground font-medium">{stat.sub}</span>}
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-background flex items-center justify-center border border-border/50">{stat.icon}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Card className="lg:col-span-3 bg-surface shadow-sm border-border">
          <CardHeader className="py-5 px-6">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">Violations by Regulation</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 pb-6 px-6">
            <div className={`h-[260px] w-full ${plotBg} rounded-lg p-2`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.regulationData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" stroke={axisLineColor} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} dy={10} interval={0} />
                  <YAxis stroke={axisLineColor} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} dx={-10} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: theme === 'dark' ? '#2A2A30' : '#E2E8F0', opacity: 0.4 }} />
                  <Bar dataKey="total" shape={<CustomStackedBar topKey="high" bottomKey="critical" topColor={getSemanticColor('High')} bottomColor={getSemanticColor('Critical')} />} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 text-[11px] md:text-xs font-medium text-muted-foreground mt-2 whitespace-nowrap">
                <div className="flex items-center gap-1.5"><SemanticIndicator status="Critical" /> Critical</div>
                <div className="flex items-center gap-1.5"><SemanticIndicator status="High" /> High</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 bg-surface shadow-sm border-border">
          <CardHeader className="py-5 px-6">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">Severity Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 pb-6">
            <div className={`h-[240px] w-full flex flex-col items-center justify-center ${plotBg} rounded-lg p-2 mx-4 max-w-[calc(100%-2rem)]`}>
              {stats.severityData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={stats.severityData} cx="50%" cy="50%" innerRadius={65} outerRadius={80} paddingAngle={2} dataKey="value" stroke="none">
                      {stats.severityData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <ShieldCheck className="w-8 h-8 mb-3 text-success" />
                  <p className="text-sm font-medium">No violations detected</p>
                </div>
              )}
              {stats.severityData.length > 0 && (
                <div className="flex flex-wrap justify-center gap-4 mt-2">
                  {stats.severityData.map((s, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs font-medium text-muted-foreground capitalize">
                      <SemanticIndicator status={s.name} /> {s.name.toLowerCase()} ({s.value})
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* FILTERS */}
      <Card className="bg-surface shadow-sm border-border overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border/50 bg-background/50 flex flex-col md:flex-row gap-4 items-center justify-between">
          <SearchInput 
            wrapperClassName="w-full md:w-80 shrink-0"
            placeholder="Search product, regulation, rule..." 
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
                  <SelectItem value="check_date-desc">Newest First</SelectItem>
                  <SelectItem value="check_date-asc">Oldest First</SelectItem>
                  <SelectItem value="product_name-asc">Name (A-Z)</SelectItem>
                  <SelectItem value="product_name-desc">Name (Z-A)</SelectItem>
                  <SelectItem value="critical-desc">Violations (High to Low)</SelectItem>
                  <SelectItem value="critical-asc">Violations (Low to High)</SelectItem>
                  <SelectItem value="product_id-asc">ID (Low to High)</SelectItem>
                  <SelectItem value="product_id-desc">ID (High to Low)</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[160px] h-9">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Filter className="w-3.5 h-3.5" />
                    <SelectValue placeholder="All Status" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="COMPLIANT"><div className="flex items-center gap-2"><SemanticIndicator status="COMPLIANT" /> Compliant</div></SelectItem>
                  <SelectItem value="NON_COMPLIANT"><div className="flex items-center gap-2"><SemanticIndicator status="NON_COMPLIANT" /> Non-Compliant</div></SelectItem>
                  <SelectItem value="PENDING"><div className="flex items-center gap-2"><SemanticIndicator status="PENDING" /> Pending</div></SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="w-[160px] h-9">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <SelectValue placeholder="All Severity" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Severity</SelectItem>
                  <SelectItem value="CRITICAL"><div className="flex items-center gap-2"><SemanticIndicator status="CRITICAL" /> Critical</div></SelectItem>
                  <SelectItem value="HIGH"><div className="flex items-center gap-2"><SemanticIndicator status="HIGH" /> High</div></SelectItem>
                  <SelectItem value="MEDIUM"><div className="flex items-center gap-2"><SemanticIndicator status="MEDIUM" /> Medium</div></SelectItem>
                  <SelectItem value="LOW"><div className="flex items-center gap-2"><SemanticIndicator status="LOW" /> Low</div></SelectItem>
                </SelectContent>
              </Select>
            </div>
            <span className="text-xs text-muted-foreground px-1">{groupedProducts.length} results</span>
          </div>
        </div>

        {/* TABLE */}
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-muted/30 text-muted-foreground text-xs font-medium border-b border-border/50 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-3">Product ID</th>
                <th className="px-6 py-3">Checked Date</th>
                <th className="px-6 py-3">Product</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3">Region</th>
                <th className="px-6 py-3">Violations</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 bg-surface">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-3 bg-muted rounded w-12"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-24"></div></td>
                    <td className="px-6 py-4 flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-muted"></div>
                      <div className="h-4 bg-muted rounded w-32"></div>
                    </td>
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-24"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-16"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-muted rounded w-20"></div></td>
                    <td className="px-6 py-4"><div className="h-6 bg-muted rounded w-24"></div></td>
                  </tr>
                ))
              ) : groupedProducts.map(p => {
                const isExpanded = expandedRow === p.product_id
                const isViolation = p.status === 'NON_COMPLIANT'
                const isCritical = p.critical_count > 0
                const productDetails = products.find(prod => prod.product_id === p.product_id)
                const category = productDetails?.category || productDetails?.description || 'N/A'
                const region = productDetails?.applicable_regions || 'Global'

                return (
                  <React.Fragment key={p.product_id}>
                    <tr
                      onClick={() => setExpandedRow(isExpanded ? null : p.product_id)}
                      className={`cursor-pointer transition-colors group ${isCritical ? 'bg-destructive/[0.03] hover:bg-destructive/[0.06]' : isViolation ? 'bg-destructive/[0.01] hover:bg-destructive/[0.03]' : 'hover:bg-muted/30'}`}
                    >
                      <td className="px-6 py-4">
                        <div className="text-xs text-muted-foreground font-medium">#{p.product_id}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-foreground">{new Date(p.check_date).toLocaleDateString()}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {isCritical && <span className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse shrink-0" />}
                          <span className="font-medium text-foreground">{p.product_name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground text-sm">{category}</td>
                      <td className="px-6 py-4">
                        <span className="text-xs font-medium text-muted-foreground">{region}</span>
                      </td>
                      <td className="px-6 py-4">
                        {p.rules.length > 0 ? (
                           <span className="font-medium text-destructive">{p.rules.length} Violations</span>
                        ) : p.status === 'PENDING' ? (
                           <span className="text-warning font-medium">Pending evaluation</span>
                        ) : (
                           <span className="text-success font-medium">No violations</span>
                        )}
                      </td>
                      <td className="px-6 py-4"><StatusBadge status={p.status} /></td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-muted/10 border-b border-border">
                        <td colSpan={7} className="p-0">
                          {p.rules.length > 0 ? (
                            <div className="divide-y divide-border/50">
                              {p.rules.map((c: any) => (
                                <div key={c.compliance_id} className="p-6 hover:bg-muted/20 transition-colors border-b border-border/50 last:border-0">
                                  {/* Full-Width Header Row */}
                                  <div className="flex flex-wrap items-center gap-3 mb-6 pb-4 border-b border-border/50">
                                    <StatusBadge status={c.severity} />
                                    <span className="font-semibold text-foreground text-base break-words">{c.regulation_name}</span>
                                    <span className="text-muted-foreground text-sm break-words">- {c.rule_name || 'Standard Check'}</span>
                                  </div>

                                  {/* Two-Column Content Grid */}
                                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-sm">
                                    <div className="lg:col-span-7 space-y-6 min-w-0">
                                      <h4 className="font-semibold text-foreground flex items-center gap-2 pb-2 border-b border-border/50 text-sm">
                                        <ShieldCheck className="w-4 h-4 text-primary" /> Violation Assessment
                                      </h4>
                                    <div className="space-y-4">
                                      <div className="p-4 bg-surface border border-border rounded-md shadow-sm">
                                        <span className="font-semibold text-muted-foreground text-xs mb-1.5 block uppercase tracking-wider">1. Initial Finding</span>
                                        <p className="text-foreground text-sm leading-relaxed break-words">{c.analyst_findings || 'No automated findings recorded.'}</p>
                                      </div>
                                      <div className="p-4 bg-surface border border-border rounded-md shadow-sm">
                                        <span className="font-semibold text-muted-foreground text-xs mb-1.5 block uppercase tracking-wider">2. Regulatory Validation</span>
                                        <p className="text-foreground text-sm leading-relaxed break-words">{c.critic_validation || 'No validation text provided.'}</p>
                                      </div>
                                      <div className="p-4 bg-destructive/5 border border-destructive/20 rounded-md shadow-sm">
                                        <span className="font-semibold text-destructive text-xs mb-1.5 block uppercase tracking-wider">3. Final Compliance Status</span>
                                        <p className="text-foreground font-medium text-sm leading-relaxed break-words">{c.judge_verdict || 'Violation confirmed.'}</p>
                                        {c.confidence_score && (
                                          <div className="mt-4 text-xs font-medium text-muted-foreground border-t border-destructive/10 pt-3">Confidence Score: <span className="text-foreground font-semibold">{c.confidence_score}%</span></div>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="lg:col-span-5 space-y-6 min-w-0">
                                    <h4 className="font-semibold text-foreground flex items-center gap-2 pb-2 border-b border-border/50 text-sm">
                                      <Scale className="w-4 h-4 text-primary" /> Legal & Remediation
                                    </h4>
                                    <div className="space-y-6">
                                      <div>
                                        <span className="font-semibold text-muted-foreground text-xs block mb-2 uppercase tracking-wider">Legal Reference</span>
                                        <p className="text-sm text-foreground italic bg-muted/40 p-3 rounded-md border-l-2 border-primary break-words whitespace-pre-wrap leading-relaxed">{c.citation || 'Legal code reference unavailable.'}</p>
                                      </div>
                                      <div>
                                        <span className="font-semibold text-muted-foreground text-xs block mb-2 uppercase tracking-wider">Engineering Recommendation</span>
                                        <p className="text-sm text-foreground bg-success/5 p-3 rounded-md border border-success/20 break-words whitespace-pre-wrap leading-relaxed">{c.engineering_fix || 'No automated fix suggested.'}</p>
                                      </div>
                                      <div className="min-w-0 w-full overflow-hidden">
                                        <span className="font-semibold text-muted-foreground text-xs block mb-2 uppercase tracking-wider">Trigger Condition</span>
                                        <div className="bg-[#F8FAFC] dark:bg-[#111113] p-4 rounded-md border border-border shadow-inner overflow-x-auto w-full">
                                          <code className="text-[#EF4444] font-mono text-[11px] whitespace-pre-wrap break-all min-w-0 inline-block w-full">{c.rule_violated || 'N/A'}</code>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="p-8 text-center text-muted-foreground">
                               <ShieldCheck className="w-8 h-8 mx-auto mb-3 text-success" />
                               <p className="text-sm font-medium">No rules were evaluated or product is perfectly compliant.</p>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })}
              {groupedProducts.length === 0 && !loading && (
                <tr><td colSpan={7} className="text-center py-16 text-muted-foreground">
                  <ShieldCheck className="w-8 h-8 mx-auto mb-3 text-muted-foreground/30" />
                  <p className="text-sm font-medium">No records found for selected filters.</p>
                </td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
