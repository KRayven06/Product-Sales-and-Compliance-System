"use client"

import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ArrowLeft, Loader2, ShieldCheck, ShieldAlert, AlertTriangle, Scale, CheckCircle2, XCircle, Clock, FileText, UploadCloud, Info, FileSearch } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ComplianceReportDTO } from '@/types/complianceReport'

export default function ProductDetailPage() {
  const params = useParams()
  const productId = params.id as string
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<{ product: any, report: ComplianceReportDTO } | null>(null)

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
      <AlertTriangle className="w-12 h-12 text-destructive" />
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
    if (status === 'NON_COMPLIANT' || status === 'FAIL' || status === 'FAILED') return { bg: 'bg-destructive/10', border: 'border-destructive/30', text: 'text-destructive', icon: ShieldAlert }
    if (status === 'PARTIALLY_COMPLIANT' || status === 'WARNING') return { bg: 'bg-warning/10', border: 'border-warning/30', text: 'text-warning', icon: AlertTriangle }
    if (status === 'COMPLIANT' || status === 'PASS' || status === 'HEALTHY') return { bg: 'bg-success/10', border: 'border-success/30', text: 'text-success', icon: ShieldCheck }
    return { bg: 'bg-muted/20', border: 'border-border', text: 'text-muted-foreground', icon: Clock }
  }

  const { bg: statusBg, border: statusBorder, text: statusText, icon: StatusIcon } = getStatusStyles(summary.status)

  const extData = typeof product.extended_compliance_data === 'string'
    ? JSON.parse(product.extended_compliance_data || '{}')
    : (product.extended_compliance_data || {})

  const businessKeys = Object.keys(extData).filter(k => k !== 'documents' && k !== 'complianceReport' && k !== 'analysisHistory')

  const documents = report.documents || []
  const evaluatedRules = report.evaluatedRules || []
  const applicableRegulations = report.applicableRegulations || []
  const timeline = report.timeline || []

  const getStatusIcon = (status: string) => {
    if (status === 'PASS' || status === 'COMPLIANT' || status === 'HEALTHY') return <CheckCircle2 className="w-4 h-4 text-success" />;
    if (status === 'FAIL' || status === 'NON_COMPLIANT' || status === 'FAILED') return <XCircle className="w-4 h-4 text-destructive" />;
    if (status === 'WARNING' || status === 'PARTIALLY_COMPLIANT') return <AlertTriangle className="w-4 h-4 text-warning" />;
    return <Info className="w-4 h-4 text-muted-foreground" />;
  };

  const getStatusColor = (status: string) => {
    if (status === 'PASS' || status === 'COMPLIANT' || status === 'HEALTHY') return 'text-success bg-success/10 border-success/20';
    if (status === 'FAIL' || status === 'NON_COMPLIANT' || status === 'FAILED') return 'text-destructive bg-destructive/10 border-destructive/20';
    if (status === 'WARNING' || status === 'PARTIALLY_COMPLIANT') return 'text-warning bg-warning/10 border-warning/20';
    return 'text-muted-foreground bg-muted/10 border-border';
  };

  return (
    <div className="container mx-auto max-w-6xl space-y-8 pb-16">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Package className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{product.product_name}</h1>
            <p className="text-sm text-muted-foreground">Product #{product.display_id || product.product_id} · {product.category || 'Uncategorized'} · {product.region_name || 'Global'}</p>
          </div>
        </div>
        <Link href="/products"><Button variant="outline" className="shadow-sm"><ArrowLeft className="w-4 h-4 mr-2" /> Catalog</Button></Link>
      </div>

      {/* 1. TOP ROW: STATUS BANNER & METRICS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className={`md:col-span-1 border ${statusBorder} ${statusBg} shadow-sm overflow-hidden`}>
          <CardHeader className="pb-2 border-b border-border/30">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Compliance Score</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="flex items-baseline gap-1">
              <div className={`text-5xl font-light tracking-tighter ${statusText}`}>{summary.score}</div>
              <div className={`text-2xl font-medium ${statusText}/70`}>/ 100</div>
            </div>
            <div className={`mt-4 text-xs font-bold px-2.5 py-1 rounded border inline-flex items-center gap-1.5 uppercase tracking-wider bg-background/50 ${statusText} ${statusBorder}`}>
              <StatusIcon className="w-4 h-4" /> {summary.status.replace('_', ' ')}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-3 border-border/50 shadow-sm bg-surface flex flex-col">
          <CardHeader className="pb-2 border-b border-border/30">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Evaluation Metrics</CardTitle>
          </CardHeader>
          <CardContent className="pt-8 grid grid-cols-2 md:grid-cols-4 gap-8 flex-1 items-center">
             <div><div className="text-3xl font-light">{summary.rulesEvaluated}</div><div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">Rules Evaluated</div></div>
             <div><div className="text-3xl font-light text-success">{summary.passedCount}</div><div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">Passed</div></div>
             <div><div className="text-3xl font-light text-destructive">{summary.failedCount}</div><div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">Failed</div></div>
             <div><div className="text-3xl font-light text-warning">{summary.warningsCount}</div><div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mt-1">Warnings</div></div>
          </CardContent>
        </Card>
      </div>

      {/* 2. THREE COLUMNS FOR METADATA */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        
        {/* Business Information */}
        <Card className="bg-surface shadow-sm border-border/50 overflow-hidden flex flex-col h-full">
          <CardHeader className="bg-transparent border-b border-border/30 p-6">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> Business Information</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-3 text-sm flex-1">
            {businessKeys.length > 0 ? businessKeys.map(key => (
              <div key={key} className="flex flex-col py-2.5 px-4 rounded-lg bg-muted/20 border border-border/40">
                <span className="text-[10px] font-bold uppercase text-muted-foreground mb-1 tracking-wider">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                <span className="text-foreground font-medium">{extData[key] || 'N/A'}</span>
              </div>
            )) : (
              <div className="text-center text-muted-foreground text-sm h-full flex flex-col justify-center pb-8 opacity-50">
                <FileText className="w-10 h-10 mx-auto mb-3" />
                No Business Info
              </div>
            )}
          </CardContent>
        </Card>

        {/* Applicable Regulations */}
        <Card className="bg-surface shadow-sm border-border/50 overflow-hidden flex flex-col h-full">
          <CardHeader className="bg-transparent border-b border-border/30 p-6">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><Scale className="w-4 h-4 text-primary" /> Applicable Regulations</CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1">
            {applicableRegulations.length > 0 ? (
              <ul className="divide-y divide-border/30">
                {applicableRegulations.map((reg: any, i: number) => (
                  <li key={i} className="p-6 text-sm hover:bg-muted/10 transition-colors">
                    <div className="font-semibold text-foreground">{reg.regulationName}</div>
                    <div className="text-xs text-muted-foreground mt-1.5 font-medium">{reg.domainName} · {reg.regionName}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-10 text-center text-muted-foreground text-sm h-full flex flex-col justify-center pb-12 opacity-50">
                <ShieldCheck className="w-10 h-10 mx-auto mb-3" />
                No Applicable Regulations
              </div>
            )}
          </CardContent>
        </Card>

        {/* Document Intelligence */}
        <Card className="bg-surface shadow-sm border-border/50 overflow-hidden flex flex-col h-full">
          <CardHeader className="bg-transparent border-b border-border/30 p-6">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><UploadCloud className="w-4 h-4 text-primary" /> Document Intelligence</CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1">
            {documents.length > 0 ? (
              <ul className="divide-y divide-border/30">
                {documents.map((doc: any, i: number) => (
                  <li key={i} className="p-6 text-sm space-y-3 hover:bg-muted/10 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="font-semibold flex items-start gap-3">
                        <div className="mt-0.5">{getStatusIcon(doc.status)}</div>
                        <span className="text-foreground leading-tight break-all">{doc.documentName}</span>
                      </div>
                      {doc.ocrConfidence !== null && (
                        <div className={`px-2.5 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap ${doc.ocrConfidence < 80 ? 'border-warning/30 text-warning bg-warning/10' : 'border-success/30 text-success bg-success/10'}`}>
                          OCR: {doc.ocrConfidence}%
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground font-medium ml-7">Type: {doc.documentType} · Pages: {doc.pageCount}</div>
                    {doc.warnings && doc.warnings.length > 0 && (
                      <div className="mt-3 ml-7 text-xs text-destructive font-medium bg-destructive/[0.03] border-l-2 border-destructive p-3 flex items-start gap-2 rounded-r-md">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div className="flex flex-col gap-1.5">
                          {doc.warnings.map((w: string, idx: number) => <span key={idx} className="leading-snug">{w}</span>)}
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-10 text-center text-muted-foreground text-sm h-full flex flex-col justify-center pb-12 opacity-50">
                <UploadCloud className="w-10 h-10 mx-auto mb-3" />
                No Evidence Collected
              </div>
            )}
          </CardContent>
        </Card>

      </div>

      {/* 3. RULE EVALUATION BREAKDOWN (FULL WIDTH) */}
      <Card className="border-border/50 shadow-sm bg-surface">
        <CardHeader className="bg-transparent border-b border-border/30 p-6 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
             <ShieldCheck className="w-4 h-4 text-primary" /> Rule Evaluation Breakdown
          </CardTitle>
          <div className="flex items-center gap-3">
            <div className={`px-3 py-1.5 rounded-md text-xs font-bold border tracking-wider bg-background ${statusText} ${statusBorder}`}>
               Total Score: {summary.score}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {evaluatedRules.length > 0 ? (
            <ul className="divide-y divide-border/30">
              {evaluatedRules.map((rule: any, i: number) => (
                <li key={i} className="p-8 space-y-6 hover:bg-muted/5 transition-colors">
                  {/* Rule Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="font-bold text-lg text-foreground">{rule.ruleName}</div>
                      <div className="text-sm font-medium text-muted-foreground mt-1">{rule.regulationName}</div>
                    </div>
                    <div className="flex items-center gap-3">
                       <div className={`px-2.5 py-1 rounded text-xs font-bold uppercase border tracking-wider ${rule.severity === 'CRITICAL' ? 'border-destructive/30 text-destructive bg-destructive/10' : 'border-warning/30 text-warning bg-warning/10'}`}>
                         {rule.severity}
                       </div>
                       <div className={`px-2.5 py-1 rounded text-xs font-bold uppercase border tracking-wider flex items-center gap-1.5 ${getStatusColor(rule.status)}`}>
                         {getStatusIcon(rule.status)} {rule.status}
                       </div>
                    </div>
                  </div>

                  {/* Score & Traceability Flow */}
                  <div className="bg-background rounded-xl p-5 text-sm border border-border/50 shadow-sm">
                     <div className="flex items-center gap-2 mb-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">
                       <FileSearch className="w-3.5 h-3.5" /> Evidence Traceability
                     </div>
                     <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 sm:gap-6 text-sm">
                       <div className="col-span-1 sm:border-r border-border/50 sm:pr-4">
                         <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5 tracking-wider">Requirement</div>
                         <div className="font-medium text-foreground line-clamp-2" title={rule.traceability.requirementName}>{rule.traceability.requirementName}</div>
                       </div>
                       <div className="col-span-1 sm:border-r border-border/50 sm:pr-4">
                         <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5 tracking-wider">Evidence Used</div>
                         <div className="font-medium text-foreground line-clamp-2 break-all" title={rule.evidenceUsed.join(', ')}>{rule.evidenceUsed.join(', ') || 'None'}</div>
                       </div>
                       <div className="col-span-2 sm:border-r border-border/50 sm:pr-4">
                         <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5 tracking-wider">OCR Validation / Snippet</div>
                         <div className="font-mono text-xs bg-muted/30 p-2 rounded-md border border-border/50 line-clamp-2 text-muted-foreground break-all" title={rule.matchedOcrSnippet || rule.traceability.actualValue || 'No Match'}>
                           {rule.matchedOcrSnippet || rule.traceability.actualValue || 'No Match'}
                         </div>
                       </div>
                       <div className="col-span-1">
                         <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1.5 tracking-wider">Score</div>
                         <div className="font-bold text-success text-base">+{rule.scoreContribution} pts</div>
                       </div>
                     </div>
                  </div>

                  {/* Fail Reason & Recommendation */}
                  {(rule.status === 'FAIL' || rule.status === 'WARNING') && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                      <div className="bg-destructive/[0.02] border-l-2 border-destructive p-4 rounded-r-xl">
                        <div className="text-[10px] font-bold text-destructive uppercase tracking-widest mb-2 flex items-center gap-2">
                          <XCircle className="w-3.5 h-3.5" /> Violation Reason
                        </div>
                        <div className="text-sm font-medium text-foreground leading-relaxed">{rule.reason}</div>
                      </div>
                      <div className="bg-warning/[0.02] border-l-2 border-warning p-4 rounded-r-xl">
                        <div className="text-[10px] font-bold text-warning uppercase tracking-widest mb-2 flex items-center gap-2">
                          <AlertTriangle className="w-3.5 h-3.5" /> Recommended Action
                        </div>
                        <div className="text-sm font-medium text-foreground leading-relaxed">{rule.recommendation || 'Review rule documentation.'}</div>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-16 text-center text-muted-foreground">
              <ShieldCheck className="w-16 h-16 mx-auto mb-4 opacity-20 text-success" />
              <p className="font-medium text-lg">Fully Compliant / No Rules</p>
              <p className="text-sm mt-1">This product is authorized or has no rules evaluated.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. TIMELINE (FULL WIDTH BOTTOM) */}
      {timeline.length > 0 && (
        <Card className="border-border/50 shadow-sm bg-surface">
          <CardHeader className="bg-transparent border-b border-border/30 p-6"><CardTitle className="text-sm font-semibold flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Timeline & Events</CardTitle></CardHeader>
          <CardContent className="p-6">
            <div className="flex overflow-x-auto pb-4 gap-8 snap-x">
              {timeline.map((event: any, i: number) => (
                <div key={i} className="flex-none w-[300px] snap-start relative">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="relative z-10 w-8 h-8 rounded-full bg-background flex items-center justify-center border-2 border-primary/20 text-primary">
                      <Clock className="w-4 h-4" />
                    </div>
                    {i !== timeline.length - 1 && <div className="absolute top-4 left-8 w-[calc(100%+2rem)] h-[2px] bg-border/40 z-0" />}
                  </div>
                  <div className="pr-4">
                    <div className="text-sm font-semibold text-foreground">{event.title}</div>
                    <div className="text-[11px] font-medium text-muted-foreground mt-1 uppercase tracking-wider">{new Date(event.date).toLocaleString()}</div>
                    <div className="text-sm text-muted-foreground mt-2.5 leading-relaxed">{event.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
