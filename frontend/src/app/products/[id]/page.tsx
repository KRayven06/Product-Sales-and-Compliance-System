"use client"

import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ArrowLeft, Loader2, ShieldCheck, ShieldAlert, AlertTriangle, Zap, Scale, CheckCircle2, XCircle, Clock, FileText, Wrench, UploadCloud } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ComplianceDashboard } from "@/components/compliance/ComplianceDashboard"
import { ComplianceReportDTO } from '@/types/complianceReport'

export default function ProductDetailPage() {
  const params = useParams()
  const productId = params.id as string
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ product: any, report: ComplianceReportDTO } | null>(null)
  const [activeTab, setActiveTab] = useState('overview')

  const fetchData = async () => {
    if (!productId) return
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(`/api/product/${productId}`).then(r => r.json())
      if (res.success) {
        setData(res.data)
      } else {
        setError(res.error || 'Failed to load product')
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load product')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [productId])

  if (error) return (
    <div className="flex flex-col items-center justify-center h-[70vh] gap-4">
      <AlertTriangle className="w-12 h-12 text-red-500" />
      <h2 className="text-xl font-bold">Failed to Load Product</h2>
      <p className="text-muted-foreground">{error}</p>
      <Button onClick={() => fetchData()}>Retry</Button>
    </div>
  )

  if (loading || !data) return (
    <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-10 h-10 text-primary animate-spin" /></div>
  )

  const { product, report } = data
  const summary = report.executiveSummary
  
  const getStatusStyles = (status: string) => {
    if (status === 'NON_COMPLIANT') return { bg: 'bg-destructive/10', border: 'border-destructive/30', text: 'text-destructive', icon: ShieldAlert }
    if (status === 'PARTIALLY_COMPLIANT') return { bg: 'bg-warning/10', border: 'border-warning/30', text: 'text-warning', icon: AlertTriangle }
    if (status === 'COMPLIANT') return { bg: 'bg-success/10', border: 'border-success/30', text: 'text-success', icon: ShieldCheck }
    return { bg: 'bg-muted/20', border: 'border-border', text: 'text-muted-foreground', icon: Clock }
  }

  const { bg: statusBg, border: statusBorder, text: statusText, icon: StatusIcon } = getStatusStyles(summary.status)

  const extData = typeof product.extended_compliance_data === 'string'
    ? JSON.parse(product.extended_compliance_data || '{}')
    : (product.extended_compliance_data || {})

  const businessKeys = Object.keys(extData).filter(k => k !== 'documents' && k !== 'complianceReport' && k !== 'analysisHistory')

  const documents = report.documents || []
  const violations = report.evaluatedRules.filter(r => r.status === 'FAIL') || []
  const applicableRegs = report.applicableRegulations?.map(r => r.regulationName) || []

  return (
    <div className="container mx-auto max-w-6xl space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Package className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{product.product_name}</h1>
            <p className="text-sm text-muted-foreground">Product #{product.product_id} · {product.category || 'Uncategorized'} · {product.region_name || 'Global'}</p>
          </div>
        </div>
        <Link href="/products"><Button variant="outline" className="shadow-sm"><ArrowLeft className="w-4 h-4 mr-2" /> Catalog</Button></Link>
      </div>

      {/* STATUS BANNER */}
      <Card className={`border ${statusBorder} ${statusBg} shadow-sm overflow-hidden`}>
        <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center bg-background/50 shadow-sm shrink-0`}>
            <StatusIcon className={`w-6 h-6 ${statusText}`} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1.5">
              <span className={`text-xl font-bold ${statusText} tracking-tight`}>{summary.status.replace('_', ' ')}</span>
              {summary.status !== 'PENDING' && summary.failedCount > 0 && (
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-background/50 ${statusText} border ${statusBorder} shadow-sm`}>
                  {summary.failedCount} Violation{summary.failedCount !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <p className="text-sm font-medium text-foreground/80">
              {summary.status !== 'PENDING' ? (
                <>Overall Compliance Score: <strong className={statusText}>{summary.score}/100</strong></>
              ) : (
                <>Compliance Analysis Pending</>
              )}
              {summary.status === 'NON_COMPLIANT' && ' · Critical violations detected.'}
              {summary.status === 'PARTIALLY_COMPLIANT' && ' · Some requirements missing. Review needed.'}
              {summary.status === 'COMPLIANT' && ' · All regulations satisfied.'}
            </p>
          </div>
          <div className="text-right hidden md:block bg-background/40 p-3 rounded-lg border border-border/50">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Applicable Regulations</p>
            <p className="text-sm font-semibold text-foreground">
              {applicableRegs.length > 0 ? applicableRegs.join(', ') : 'None Detected'}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex bg-muted/30 p-1 rounded-lg w-full max-w-[400px] mb-6">
        <button 
          onClick={() => setActiveTab('overview')}
          className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'overview' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:bg-muted/50'}`}
        >
          Product Overview
        </button>
        <button 
          onClick={() => setActiveTab('compliance')}
          className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'compliance' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:bg-muted/50'}`}
        >
          Compliance Intelligence
        </button>
      </div>

      {activeTab === 'overview' && (
      <div className="space-y-6">

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: ATTRIBUTES & DOCS */}
        <div className="space-y-6">
          <Card className="bg-surface shadow-sm border-border/50 overflow-hidden">
            <CardHeader className="bg-transparent border-b border-border/30 p-6">
              <CardTitle className="text-sm font-semibold flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> Business Information</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-3 text-sm">
              {businessKeys.length > 0 ? businessKeys.map(key => (
                <div key={key} className="flex flex-col py-2.5 px-4 rounded-lg bg-muted/20 border border-border/40">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground mb-1 tracking-wider">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                  <span className="text-foreground font-medium">{extData[key] || 'N/A'}</span>
                </div>
              )) : (
                <p className="text-muted-foreground italic text-xs">No business information provided.</p>
              )}
            </CardContent>
          </Card>

          {/* Conditional Rendering: Only render if we have evaluated something and documents might be expected */}
          {summary.status !== 'PENDING' && documents.length > 0 && (
            <Card className="bg-surface shadow-sm border-border/50 overflow-hidden">
              <CardHeader className="bg-transparent border-b border-border/30 p-6">
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><UploadCloud className="w-4 h-4 text-primary" /> Evidence Collected</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-3">
                {documents.map((doc: any, i: number) => (
                  <div key={i} className="flex flex-col py-3 px-4 rounded-lg bg-muted/20 border border-border/40">
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
                      <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                      {doc.documentType.replace(/_/g, ' ')}
                    </div>
                    {doc.documentName && <p className="text-[11px] font-medium text-muted-foreground mt-1.5 ml-6.5 break-all">{doc.documentName}</p>}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* RIGHT: COMPLIANCE ANALYSIS */}
        <div className="lg:col-span-2 space-y-6">
          {summary.status !== 'PENDING' && (
            <Card className="bg-surface shadow-sm border-border/50 overflow-hidden">
              <CardHeader className="bg-transparent border-b border-border/30 p-6 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Scale className="w-4 h-4 text-primary" /> Compliance Analysis Breakdown
                </CardTitle>
                {violations.length > 0 && (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-destructive/10 text-destructive border border-destructive/20 uppercase tracking-wider">
                    {violations.length} violation{violations.length !== 1 ? 's' : ''}
                  </span>
                )}
              </CardHeader>
              <CardContent className="p-0">
                {violations.length > 0 ? (
                  <div className="divide-y divide-border/30">
                    {violations.map((v: any, idx: number) => (
                      <div key={idx} className="p-8 hover:bg-muted/5 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                          <div>
                            <span className="font-bold text-lg text-foreground">{v.regulationName}</span>
                          </div>
                          <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded border tracking-wider ${
                            v.severity === 'CRITICAL' ? 'bg-destructive/10 text-destructive border-destructive/30' : 'bg-warning/10 text-warning border-warning/30'
                          }`}>{v.severity}</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div className="bg-destructive/[0.02] border-l-2 border-destructive p-4 rounded-r-xl">
                            <div className="flex items-center gap-2 mb-2">
                              <ShieldAlert className="w-3.5 h-3.5 text-destructive" />
                              <span className="text-[10px] font-bold text-destructive uppercase tracking-widest">Violation Details</span>
                            </div>
                            <p className="text-sm text-foreground font-medium leading-relaxed">{v.reason}</p>
                            {v.traceability?.actualValue && (
                              <div className="mt-3 text-xs font-mono text-destructive/80 bg-destructive/10 p-2 rounded-md border border-destructive/20 line-clamp-3 break-all">
                                {v.traceability.actualValue}
                              </div>
                            )}
                          </div>
                          
                          <div className="space-y-4">
                            {v.recommendation && (
                              <div className="bg-success/[0.02] border-l-2 border-success p-4 rounded-r-xl">
                                <div className="flex items-center gap-2 mb-2">
                                  <Wrench className="w-3.5 h-3.5 text-success" />
                                  <span className="text-[10px] font-bold text-success uppercase tracking-widest">Required Action</span>
                                </div>
                                <p className="text-sm font-medium text-foreground leading-relaxed">{v.recommendation}</p>
                              </div>
                            )}

                            {v.traceability?.clauseNumber && (
                              <div className="bg-muted/20 p-4 rounded-xl border border-border/50">
                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Legal Reference</span>
                                <p className="text-sm font-semibold text-foreground mt-1.5">Clause {v.traceability.clauseNumber}</p>
                                {v.traceability.requirementName && <p className="text-xs font-medium text-muted-foreground mt-1 line-clamp-2">{v.traceability.requirementName}</p>}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <ShieldCheck className="w-16 h-16 mx-auto mb-4 text-success opacity-80" />
                    <p className="font-semibold text-lg text-foreground">Fully Compliant</p>
                    <p className="text-sm text-muted-foreground mt-1">No regulatory violations detected. Product is authorized for all applicable jurisdictions.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      
      {/* ANALYSIS HISTORY */}
      {report.timeline && report.timeline.length > 0 && (
        <Card className="bg-surface shadow-sm border-border/50 overflow-hidden">
          <CardHeader className="bg-transparent border-b border-border/30 p-6">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Timeline & Events</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="text-[10px] text-muted-foreground uppercase tracking-widest bg-muted/20 border-b border-border/50">
                  <tr>
                    <th className="px-6 py-4 font-bold">Date</th>
                    <th className="px-6 py-4 font-bold">Type</th>
                    <th className="px-6 py-4 font-bold">Event</th>
                    <th className="px-6 py-4 font-bold w-full">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {[...report.timeline].map((historyItem: any, idx: number) => (
                    <tr key={idx} className="hover:bg-muted/10 transition-colors">
                      <td className="px-6 py-5 whitespace-nowrap text-xs font-semibold text-muted-foreground">{new Date(historyItem.date).toLocaleString()}</td>
                      <td className="px-6 py-5 font-bold text-[10px] uppercase tracking-widest text-muted-foreground">{historyItem.type}</td>
                      <td className="px-6 py-5 font-semibold text-foreground text-sm">{historyItem.title}</td>
                      <td className="px-6 py-5 text-sm font-medium text-muted-foreground truncate max-w-[400px]">{historyItem.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
      </div>
      )}

      {activeTab === 'compliance' && (
        <ComplianceDashboard productId={productId} />
      )}
    </div>
  )
}
