"use client"

import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ArrowLeft, Loader2, ShieldCheck, ShieldAlert, AlertTriangle, Zap, Scale, CheckCircle2, XCircle, Clock, FileText, Wrench } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function ProductDetailPage() {
  const params = useParams()
  const productId = params.id as string
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<any>(null)

  const fetchData = async () => {
    if (!productId) return
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(\`/api/product/\${productId}\`).then(r => r.json())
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

  const { product, compliance, summary } = data
  const statusColor = summary.status === 'RESTRICTED' ? 'red' : summary.status === 'WARNING' ? 'amber' : 'emerald'
  const StatusIcon = summary.status === 'RESTRICTED' ? ShieldAlert : summary.status === 'WARNING' ? AlertTriangle : ShieldCheck

  const boolAttrs = [
    { key: 'has_expiry_date', label: 'Expiry Date' },
    { key: 'has_user_consent', label: 'User Consent' },
    { key: 'stores_personal_data', label: 'Stores Personal Data' },
    { key: 'has_return_policy', label: 'Return Policy' },
    { key: 'uses_ai_decision_making', label: 'AI Decision Making' },
    { key: 'tracks_user_behavior', label: 'Tracks Behavior' },
    { key: 'shared_with_third_parties', label: 'Third-Party Sharing' },
    { key: 'collects_location', label: 'Collects Location' },
    { key: 'has_privacy_policy', label: 'Privacy Policy' },
    { key: 'uses_biometrics', label: 'Uses Biometrics' },
    { key: 'automated_decision_making', label: 'Automated Decisions' },
  ]

  const violations = compliance.filter((c: any) => c.status === 'NON_COMPLIANT')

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
        <CardContent className="p-5 flex items-center gap-4">
          <div className={`w-14 h-14 rounded-xl flex items-center justify-center bg-${statusColor}-500/10 shrink-0`}>
            <StatusIcon className={`w-7 h-7 text-${statusColor}-500`} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <span className={`text-lg font-black text-${statusColor}-600 uppercase`}>{summary.status}</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full bg-${statusColor}-500/10 text-${statusColor}-600 border border-${statusColor}-500/20`}>
                {summary.totalViolations} violation{summary.totalViolations !== 1 ? 's' : ''} · {summary.totalChecks} checks
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Confidence Score: <strong className="text-foreground">{summary.confidenceScore}%</strong>
              {summary.status === 'RESTRICTED' && ' · Sales are blocked for this product.'}
              {summary.status === 'WARNING' && ' · Sales allowed with advisory warnings.'}
              {summary.status === 'COMPLIANT' && ' · Product is cleared for sale.'}
            </p>
          </div>
          <div className="text-right hidden md:block">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Price</p>
            <p className="text-2xl font-black text-foreground">${parseFloat(product.price).toFixed(2)}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: ATTRIBUTES */}
        <Card className="bg-card shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="text-sm flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> Compliance Attributes</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-2">
            {boolAttrs.map(attr => {
              const val = !!product[attr.key]
              return (
                <div key={attr.key} className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/10">
                  <span className="text-sm text-foreground">{attr.label}</span>
                  {val ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">YES</span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-500 border border-slate-500/20">NO</span>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>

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
                  {violations.map((c: any, idx: number) => (
                    <div key={idx} className={`p-5 rounded-xl border-2 ${c.severity === 'CRITICAL' ? 'border-red-500/30 bg-red-500/[0.03]' : 'border-amber-500/30 bg-amber-500/[0.03]'}`}>
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <span className="font-black text-base text-foreground">{c.law_name}</span>
                          <span className="text-muted-foreground text-sm ml-2">— {c.article}</span>
                        </div>
                        <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                          c.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-600 border border-red-500/20' : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                        }`}>{c.severity}</span>
                      </div>

                      {/* 3-Stage Agent Reasoning */}
                      <div className="space-y-3">
                        <div className="p-3 bg-blue-500/5 border border-blue-500/15 rounded-lg">
                          <div className="flex items-center gap-1.5 mb-1">
                            <Zap className="w-3 h-3 text-blue-500" />
                            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">1. Analyst Findings</span>
                          </div>
                          <p className="text-sm text-foreground">{c.analyst_findings || 'No findings.'}</p>
                        </div>
                        <div className="p-3 bg-amber-500/5 border border-amber-500/15 rounded-lg">
                          <div className="flex items-center gap-1.5 mb-1">
                            <Scale className="w-3 h-3 text-amber-500" />
                            <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">2. Critic Validation</span>
                          </div>
                          <p className="text-sm text-foreground">{c.critic_validation || 'No validation.'}</p>
                        </div>
                        <div className="p-3 bg-red-500/5 border border-red-500/15 rounded-lg">
                          <div className="flex items-center gap-1.5 mb-1">
                            <ShieldAlert className="w-3 h-3 text-red-500" />
                            <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider">3. Judge Verdict</span>
                          </div>
                          <p className="text-sm text-foreground font-medium">{c.judge_verdict || 'No verdict.'}</p>
                          {c.confidence_score && (
                            <p className="mt-1 text-[10px] text-muted-foreground">Confidence: <strong className="text-primary">{c.confidence_score}%</strong></p>
                          )}
                        </div>
                      </div>

                      {/* Citation + Fix */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                        {c.citation && (
                          <div className="p-3 bg-muted/30 rounded-lg border-l-2 border-primary">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Legal Citation</span>
                            <p className="text-xs italic text-foreground mt-1">{c.citation}</p>
                          </div>
                        )}
                        {c.engineering_fix && (
                          <div className="p-3 bg-emerald-500/5 border border-emerald-500/15 rounded-lg">
                            <div className="flex items-center gap-1.5 mb-1">
                              <Wrench className="w-3 h-3 text-emerald-500" />
                              <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Engineering Fix</span>
                            </div>
                            <p className="text-xs font-mono text-emerald-700">{c.engineering_fix}</p>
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
    </div>
  )
}
