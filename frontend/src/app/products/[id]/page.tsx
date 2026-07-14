"use client"

import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ArrowLeft, Loader2, ShieldCheck, ShieldAlert, AlertTriangle, Zap, Scale, CheckCircle2, XCircle, Clock, FileText, Wrench, UploadCloud } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ComplianceDashboard } from "@/components/compliance/ComplianceDashboard"

export default function ProductDetailPage() {
  const params = useParams()
  const productId = params.id as string
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<any>(null)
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

  const { product, report, summary } = data
  const statusColor = summary.status === 'NON_COMPLIANT' ? 'red' : summary.status === 'PARTIALLY_COMPLIANT' ? 'amber' : summary.status === 'PENDING' ? 'slate' : 'emerald'
  const StatusIcon = summary.status === 'NON_COMPLIANT' ? ShieldAlert : summary.status === 'PARTIALLY_COMPLIANT' ? AlertTriangle : ShieldCheck

  const extData = typeof product.extended_compliance_data === 'string'
    ? JSON.parse(product.extended_compliance_data || '{}')
    : (product.extended_compliance_data || {})

  const documents = extData.documents || []
  const businessKeys = Object.keys(extData).filter(k => k !== 'documents' && k !== 'complianceReport')

  const violations = report?.violations || []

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
      <Card className={`border-2 border-${statusColor}-500/30 bg-${statusColor}-500/5 shadow-sm overflow-hidden`}>
        <CardContent className="p-5 flex flex-col md:flex-row items-start md:items-center gap-4">
          <div className={`w-14 h-14 rounded-xl flex items-center justify-center bg-${statusColor}-500/10 shrink-0`}>
            <StatusIcon className={`w-7 h-7 text-${statusColor}-500`} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <span className={`text-lg font-black text-${statusColor}-600 uppercase`}>{summary.status.replace('_', ' ')}</span>
              {report && (
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full bg-${statusColor}-500/10 text-${statusColor}-600 border border-${statusColor}-500/20`}>
                  {summary.totalViolations} Violation{summary.totalViolations !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {report ? (
                <>Overall Compliance Score: <strong className={`text-${statusColor}-600`}>{summary.confidenceScore}/100</strong></>
              ) : (
                <>Compliance Analysis Pending</>
              )}
              {summary.status === 'NON_COMPLIANT' && ' · Critical violations detected.'}
              {summary.status === 'PARTIALLY_COMPLIANT' && ' · Some requirements missing. Review needed.'}
              {summary.status === 'COMPLIANT' && ' · All regulations satisfied.'}
            </p>
          </div>
          <div className="text-right hidden md:block">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Applicable Regulations</p>
            <p className="text-sm font-semibold text-foreground mt-1">
              {report?.applicableRegulations?.join(', ') || 'None Detected'}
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
          <Card className="bg-card shadow-sm border-border overflow-hidden">
            <CardHeader className="bg-muted/10 border-b py-4">
              <CardTitle className="text-sm flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> Business Information</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2 text-sm">
              {businessKeys.length > 0 ? businessKeys.map(key => (
                <div key={key} className="flex flex-col py-2 px-3 rounded-lg bg-muted/10">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground mb-1">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                  <span className="text-foreground font-medium">{extData[key] || 'N/A'}</span>
                </div>
              )) : (
                <p className="text-muted-foreground italic text-xs">No business information provided.</p>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card shadow-sm border-border overflow-hidden">
            <CardHeader className="bg-muted/10 border-b py-4">
              <CardTitle className="text-sm flex items-center gap-2"><UploadCloud className="w-4 h-4 text-primary" /> Uploaded Documents</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2">
              {documents.length > 0 ? documents.map((doc: string) => (
                <div key={doc} className="flex items-center gap-2 py-2 px-3 rounded-lg bg-muted/10 text-sm font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  {doc}
                </div>
              )) : (
                <div className="flex items-center gap-2 py-2 px-3 rounded-lg bg-red-500/10 text-sm font-medium text-red-600">
                  <XCircle className="w-4 h-4 shrink-0" />
                  No documents attached
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: COMPLIANCE ANALYSIS (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-card shadow-sm border-border overflow-hidden">
            <CardHeader className="bg-muted/10 border-b py-4">
              <CardTitle className="text-sm flex items-center gap-2">
                <Scale className="w-4 h-4 text-primary" /> Compliance Analysis Breakdown
                {violations.length > 0 && (
                  <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-500 border border-red-500/20">
                    {violations.length} violation{violations.length !== 1 ? 's' : ''}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {violations.length > 0 ? (
                <div className="space-y-5">
                  {violations.map((v: any, idx: number) => (
                    <div key={idx} className={`p-5 rounded-xl border-2 ${v.severity === 'CRITICAL' ? 'border-red-500/30 bg-red-500/[0.03]' : 'border-amber-500/30 bg-amber-500/[0.03]'}`}>
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <span className="font-black text-base text-foreground">{v.regulationName}</span>
                        </div>
                        <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                          v.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-600 border border-red-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                        }`}>{v.severity}</span>
                      </div>

                      <div className="space-y-3">
                        <div className="p-3 bg-red-500/5 border border-red-500/15 rounded-lg">
                          <div className="flex items-center gap-1.5 mb-1">
                            <ShieldAlert className="w-3 h-3 text-red-500" />
                            <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider">Violation Details</span>
                          </div>
                          <p className="text-sm text-foreground font-medium">{v.description}</p>
                          {v.missingEvidence && (
                            <p className="mt-2 text-xs font-mono text-red-700 bg-red-500/10 p-1.5 rounded">{v.missingEvidence}</p>
                          )}
                        </div>
                      </div>

                      {/* Citation + Fix */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                        <div className="p-3 bg-emerald-500/5 border border-emerald-500/15 rounded-lg">
                          <div className="flex items-center gap-1.5 mb-1">
                            <Wrench className="w-3 h-3 text-emerald-500" />
                            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Required Action</span>
                          </div>
                          <p className="text-xs font-medium text-emerald-700">{v.recommendedFix}</p>
                        </div>

                        {v.legalReference && (
                          <div className="p-3 bg-muted/30 rounded-lg border-l-2 border-primary">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Legal Reference</span>
                            <p className="text-xs italic text-foreground mt-1">{v.legalReference}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <ShieldCheck className="w-12 h-12 mx-auto mb-3 text-emerald-400" />
                  <p className="font-bold text-emerald-600">Fully Compliant</p>
                  <p className="text-xs text-muted-foreground mt-1">No regulatory violations detected. Product is authorized for all applicable jurisdictions.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      {/* ANALYSIS HISTORY */}
      {extData.analysisHistory && extData.analysisHistory.length > 0 && (
        <Card className="bg-card shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="text-sm flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Analysis History</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground bg-muted/5 border-b">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Run Date</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Score</th>
                    <th className="px-4 py-3 font-semibold">Violations</th>
                    <th className="px-4 py-3 font-semibold">Documents Evaluated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[...extData.analysisHistory].reverse().map((historyItem: any, idx: number) => (
                    <tr key={idx} className="hover:bg-muted/5">
                      <td className="px-4 py-3 whitespace-nowrap">{new Date(historyItem.timestamp).toLocaleString()}</td>
                      <td className="px-4 py-3 font-medium">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase
                          ${historyItem.status === 'COMPLIANT' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 
                            historyItem.status === 'NON_COMPLIANT' ? 'bg-red-500/10 text-red-600 border border-red-500/20' : 
                            historyItem.status === 'PARTIALLY_COMPLIANT' ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' : 
                            'bg-slate-500/10 text-slate-600 border border-slate-500/20'}`}>
                          {historyItem.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold">{historyItem.score}</td>
                      <td className={`px-4 py-3 font-medium ${historyItem.violationsCount > 0 ? 'text-red-500' : 'text-muted-foreground'}`}>{historyItem.violationsCount}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground max-w-[300px] truncate" title={historyItem.documentsUsed?.join(', ')}>
                        {historyItem.documentsUsed?.join(', ') || 'None'}
                      </td>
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
