"use client"

import React, { useEffect, useState, useMemo } from 'react'
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { SearchInput } from "@/components/ui/search-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Activity, Clock, Loader2, Search, Filter, Database, Plus, RefreshCw, Trash2, FileText, Package, ShoppingCart, ShieldCheck, ArrowDownUp } from "lucide-react"

export default function AuditLogsPage() {
  const [loading, setLoading] = useState(true)
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterAction, setFilterAction] = useState('ALL')
  const [filterTable, setFilterTable] = useState('ALL')

  useEffect(() => {
    fetch('/api/audit-log')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          const sorted = data.data.sort((a: any, b: any) =>
            new Date(b.action_timestamp).getTime() - new Date(a.action_timestamp).getTime()
          )
          setAuditLogs(sorted)
        }
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const actionConfig: Record<string, { icon: React.ReactNode, bg: string, text: string, border: string }> = {
    'INSERT': { icon: <Plus className="w-3 h-3" />, bg: 'bg-emerald-500/10', text: 'text-emerald-500', border: 'border-emerald-500/20' },
    'UPDATE': { icon: <RefreshCw className="w-3 h-3" />, bg: 'bg-blue-500/10', text: 'text-blue-500', border: 'border-blue-500/20' },
    'DELETE': { icon: <Trash2 className="w-3 h-3" />, bg: 'bg-red-500/10', text: 'text-red-500', border: 'border-red-500/20' },
    'COMPLIANCE_CHECK': { icon: <ShieldCheck className="w-3 h-3" />, bg: 'bg-purple-500/10', text: 'text-purple-500', border: 'border-purple-500/20' },
  }

  const tableIcon = (tableName: string) => {
    if (tableName === 'Product') return <Package className="w-4 h-4" />
    if (tableName === 'Sale' || tableName === 'Sale_Product') return <ShoppingCart className="w-4 h-4" />
    if (tableName?.includes('Compliance')) return <ShieldCheck className="w-4 h-4" />
    return <Database className="w-4 h-4" />
  }

  const getActionBadge = (action: string) => {
    const cfg = actionConfig[action] || { icon: <FileText className="w-3 h-3" />, bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' }
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
        {cfg.icon} {action}
      </span>
    )
  }

  const uniqueActions = useMemo(() => Array.from(new Set(auditLogs.map(l => l.action_type))), [auditLogs])
  const uniqueTables = useMemo(() => Array.from(new Set(auditLogs.map(l => l.table_name))), [auditLogs])

  const filtered = useMemo(() => {
    let data = [...auditLogs]
    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      data = data.filter(l => l.details?.toLowerCase().includes(q) || l.table_name?.toLowerCase().includes(q))
    }
    if (filterAction !== 'ALL') data = data.filter(l => l.action_type === filterAction)
    if (filterTable !== 'ALL') data = data.filter(l => l.table_name === filterTable)
    return data
  }, [auditLogs, searchTerm, filterAction, filterTable])

  // Group by date
  const grouped = useMemo(() => {
    const groups: Record<string, typeof filtered> = {}
    filtered.forEach(log => {
      const dateKey = new Date(log.action_timestamp).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
      if (!groups[dateKey]) groups[dateKey] = []
      groups[dateKey].push(log)
    })
    return groups
  }, [filtered])

  const relativeTime = (ts: string) => {
    const diff = Date.now() - new Date(ts).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    return `${days}d ago`
  }

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-10 h-10 text-primary animate-spin" /></div>

  return (
    <div className="container mx-auto max-w-5xl space-y-6">
      {/* HEADER */}
      <div className="flex items-center gap-3">
        <Activity className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Audit Trail</h1>
          <p className="text-sm text-muted-foreground">Immutable system activity log</p>
        </div>
      </div>

      {/* INFO BANNER */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 border border-primary/20 p-5">
        <div className="absolute -right-8 -top-8 opacity-[0.04]"><Database className="w-40 h-40" /></div>
        <div className="flex items-start gap-3 relative z-10">
          <Database className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="text-sm">
            <strong className="text-primary">Automated Audit Logging.</strong>
            <span className="text-muted-foreground ml-1">
              All system events are automatically recorded and cryptographically secured. This audit trail cannot be modified or bypassed.
            </span>
          </div>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-surface shadow-sm border-border overflow-hidden">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0"><Activity className="w-5 h-5 text-blue-500" /></div>
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Events</p>
              <p className="text-xl font-black">{auditLogs.length}</p>
            </div>
          </CardContent>
        </Card>
        {['INSERT', 'UPDATE', 'DELETE'].map(action => {
          const count = auditLogs.filter(l => l.action_type === action).length
          const cfg = actionConfig[action]
          return (
            <Card key={action} className="bg-surface shadow-sm border-border overflow-hidden">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${cfg.bg} flex items-center justify-center shrink-0 ${cfg.text}`}>{cfg.icon}</div>
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{action}s</p>
                  <p className={`text-xl font-black ${cfg.text}`}>{count}</p>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* FILTERS */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
        <SearchInput 
          wrapperClassName="w-full md:w-80 shrink-0"
          placeholder="Search logs..." 
          value={searchTerm} 
          onChange={e => setSearchTerm(e.target.value)} 
        />
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Filter className="w-3.5 h-3.5" />
            <Select value={filterAction} onValueChange={setFilterAction}>
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <SelectValue placeholder="All Actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Actions</SelectItem>
                {uniqueActions.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Database className="w-3.5 h-3.5" />
            <Select value={filterTable} onValueChange={setFilterTable}>
              <SelectTrigger className="w-[140px] h-8 text-xs">
                <SelectValue placeholder="All Tables" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Tables</SelectItem>
                {uniqueTables.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <span className="text-[10px] text-muted-foreground bg-muted px-2 py-1 rounded font-semibold">{filtered.length} events</span>
        </div>
      </div>

      {/* TIMELINE */}
      <div className="space-y-8">
        {Object.entries(grouped).map(([dateLabel, logs]) => (
          <div key={dateLabel}>
            {/* Date Header */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-bold text-foreground">{dateLabel}</h3>
              <div className="flex-1 h-px bg-border" />
              <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded font-semibold">{logs.length} events</span>
            </div>

            {/* Timeline Items */}
            <div className="ml-4 border-l-2 border-border pl-6 space-y-0">
              {logs.map((log, idx) => (
                <div key={log.log_id} className="relative group">
                  {/* Timeline dot */}
                  <div className={`absolute -left-[31px] top-5 w-3 h-3 rounded-full border-2 border-background ${
                    log.action_type === 'INSERT' ? 'bg-emerald-500' :
                    log.action_type === 'UPDATE' ? 'bg-blue-500' :
                    log.action_type === 'DELETE' ? 'bg-red-500' : 'bg-slate-400'
                  }`} />

                  <div className="py-3 px-4 rounded-lg hover:bg-muted/30 transition-colors cursor-default">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                      {/* Action badge */}
                      {getActionBadge(log.action_type)}

                      {/* Table badge */}
                      <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        {tableIcon(log.table_name)}
                        <span className="font-semibold">{log.table_name}</span>
                        <span className="text-muted-foreground/50">#{log.record_id}</span>
                      </div>

                      {/* Timestamp */}
                      <div className="sm:ml-auto flex items-center gap-1.5 text-[10px] text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(log.action_timestamp).toLocaleTimeString()}</span>
                        <span className="text-muted-foreground/50">·</span>
                        <span className="font-medium">{relativeTime(log.action_timestamp)}</span>
                      </div>
                    </div>

                    {/* Details */}
                    <p className="mt-2 text-sm text-foreground/80 leading-relaxed">
                      {log.details}
                    </p>
                  </div>

                  {idx < logs.length - 1 && <div className="h-px bg-border/50 mx-4" />}
                </div>
              ))}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="text-center py-20">
            <Activity className="w-12 h-12 mx-auto mb-4 text-muted-foreground/20" />
            <p className="text-semibold text-muted-foreground">No audit events found.</p>
            <p className="text-xs text-muted-foreground/60 mt-1">Try performing an action to generate a log entry.</p>
          </div>
        )}
      </div>
    </div>
  )
}
