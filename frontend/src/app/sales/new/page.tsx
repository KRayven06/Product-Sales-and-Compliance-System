"use client"

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ShoppingCart, ArrowLeft, Loader2, CheckCircle2, XCircle, AlertTriangle, ShieldCheck, ShieldAlert, Package, Clock, Zap, Scale } from "lucide-react"
import { StatusBadge } from "@/components/Badges"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NumberInput } from "@/components/ui/number-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/app/providers'
import { useToast } from "@/components/ui/toast"

export default function CreateSalePage() {
  const router = useRouter()
  const { user } = useAuth()
  const { success: toastSuccess, error: toastError } = useToast()
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState<any[]>([])

  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const [complianceRecords, setComplianceRecords] = useState<any[]>([])

  useEffect(() => {
    Promise.all([
      fetch('/api/products').then(r => r.json()),
      fetch('/api/compliance').then(r => r.json())
    ]).then(([pData, cData]) => {
      if (pData.success) {
        setProducts(pData.data)
        if (pData.data.length > 0) setProductId(pData.data[0].product_id.toString())
      }
      if (cData.success) setComplianceRecords(cData.data)
    }).catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const selectedProduct = products.find(p => p.product_id.toString() === productId)
  const unitPrice = selectedProduct ? parseFloat(selectedProduct.price) : 0
  const qty = parseInt(quantity) || 0
  const totalAmount = unitPrice * qty

  const getDerivedStatus = (s: string | null | undefined) => {
    if (!s) return 'COMPLIANT'
    if (s === 'NON_COMPLIANT') return 'NON_COMPLIANT'
    if (s === 'PARTIALLY_COMPLIANT') return 'PARTIALLY_COMPLIANT'
    if (s === 'PENDING') return 'PENDING'
    return 'COMPLIANT'
  }

  const selectedCompliance = complianceRecords.find(c => String(c?.productId) === productId)
  const nonCompliantRules: any[] = selectedCompliance?.evaluatedRules?.filter((r: any) => r.status === 'FAIL') || []
  const criticalViolations = nonCompliantRules.filter((r: any) => r.severity === 'CRITICAL')
  const highViolations = nonCompliantRules.filter((r: any) => r.severity === 'HIGH')
  const hasCriticalViolations = criticalViolations.length > 0
  const hasHighViolations = highViolations.length > 0

  const status = getDerivedStatus(selectedProduct?.compliance_status)
  const isNonCompliant = status === 'NON_COMPLIANT'
  const isPartiallyCompliant = status === 'PARTIALLY_COMPLIANT'
  const isPending = status === 'PENDING'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!productId || qty <= 0 || hasCriticalViolations) return

    setIsSubmitting(true)
    setSuccessMsg('')
    setErrorMsg('')

    try {
      const res = await fetch('/api/sale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id || 1,
          regionId: selectedProduct?.region_id || 1,
          totalAmount,
          items: [{ productId: parseInt(productId), quantity: qty, unitPrice }]
        })
      })

      const data = await res.json()
      if (data.success) {
        setSuccessMsg(`Transaction #${data.data.displayId || data.data.saleId} recorded successfully!`)
        toastSuccess('Sale Recorded', `Transaction #${data.data.displayId || data.data.saleId} processed.`)
        setTimeout(() => router.push('/sales'), 1500)
      } else {
        setErrorMsg(data.error || 'Failed to process sale transaction.')
        toastError('Transaction Failed', data.error || 'Compliance gate blocked this sale.')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error occurred.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="w-10 h-10 text-primary animate-spin" /></div>

  return (
    <div className="container mx-auto max-w-7xl space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShoppingCart className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Create Sale</h1>
            <p className="text-sm text-muted-foreground">Record a new compliant transaction</p>
          </div>
        </div>
        <Link href="/sales">
          <Button variant="outline" className="flex items-center gap-2 shadow-sm">
            <ArrowLeft className="w-4 h-4" /> Back to Ledger
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* LEFT: FORM (2 cols) */}
        <Card className="lg:col-span-2 bg-surface shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-muted/10 border-b p-6">
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="w-5 h-5 text-primary" /> Transaction Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* PRODUCT SELECT */}
              <div className="space-y-2.5">
                <Label htmlFor="product">Select Product</Label>
                <Select 
                  value={productId} 
                  onValueChange={v => { setProductId(v); setErrorMsg(''); setSuccessMsg(''); }}
                >
                  <SelectTrigger id="product" className="h-11">
                    <SelectValue placeholder="Select a product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map(p => (
                      <SelectItem key={p.product_id} value={p.product_id.toString()}>
                        {p.product_name} — ${parseFloat(p.price).toFixed(2)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* COMPLIANCE DECISION BANNER */}
              {hasCriticalViolations && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-700">
                  <ShieldAlert className="w-5 h-5 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold text-sm">Sale Blocked — CRITICAL regulatory violation</p>
                    <p className="text-xs mt-1 text-red-600">This product cannot be sold until the following issues are resolved:</p>
                    <ul className="list-disc ml-5 mt-2 text-xs font-semibold space-y-0.5">
                      {criticalViolations.map((v, i) => (
                        <li key={i}>{v.regulationName || 'Regulation'} — {v.ruleName || 'Rule'}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {!hasCriticalViolations && hasHighViolations && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-amber-700">
                  <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold text-sm">Compliance Warning — HIGH severity</p>
                    <p className="text-xs mt-1">This product has HIGH-severity violations. You may proceed, but review is recommended.</p>
                  </div>
                </div>
              )}

              {nonCompliantRules.length > 0 && !hasCriticalViolations && !hasHighViolations && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-amber-700">
                  <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold text-sm">Low-severity compliance notes</p>
                    <p className="text-xs mt-1">Minor compliance issues exist. Sale is permitted.</p>
                  </div>
                </div>
              )}

              {/* QUANTITY AND REGION */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <Label htmlFor="quantity">Quantity</Label>
                  <NumberInput
                    id="quantity" min="1"
                    value={quantity} onChange={e => setQuantity(e.target.value)}
                    required className="h-11 shadow-sm"
                  />
                </div>
              </div>

              {/* PRICE CALCULATOR */}
              <div className="p-5 bg-gradient-to-br from-muted/40 to-muted/20 border border-border rounded-xl">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Unit Price</p>
                    <p className="text-lg font-bold text-foreground">${unitPrice.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Quantity</p>
                    <p className="text-lg font-bold text-foreground">×{qty}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Total</p>
                    <p className="text-2xl font-black text-primary">${totalAmount.toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* SUBMIT */}
              <Button
                type="submit"
                disabled={isSubmitting || hasCriticalViolations || qty <= 0}
                className={`w-full text-base h-12 shadow-sm ${hasCriticalViolations ? 'bg-red-100 text-red-400 cursor-not-allowed border border-red-200' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}`}
              >
                {isSubmitting ? (
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                ) : hasCriticalViolations ? (
                  'Blocked — CRITICAL Violation'
                ) : (
                  'Confirm & Process Sale'
                )}
              </Button>

              {/* SUCCESS */}
              {successMsg && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-3 text-emerald-700">
                  <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" />
                  <p className="font-semibold">{successMsg}</p>
                </div>
              )}

              {/* ERROR */}
              {errorMsg && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-red-700">
                  <XCircle className="w-5 h-5 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">Transaction Failed</p>
                    <p className="text-sm mt-1">{errorMsg}</p>
                  </div>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {/* RIGHT: COMPLIANCE PANEL (3 cols) */}
        <div className="lg:col-span-3 space-y-6">
          {/* PRODUCT INFO */}
          <Card className="bg-surface shadow-sm border-border overflow-hidden">
            <CardHeader className="bg-muted/10 border-b p-5">
              <CardTitle className="text-sm flex items-center gap-2">
                <Package className="w-4 h-4 text-primary" /> Product Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {selectedProduct ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Name</p>
                    <p className="text-sm font-bold text-foreground mt-0.5">{selectedProduct.product_name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Category</p>
                    <p className="text-sm text-foreground mt-0.5">{selectedProduct.category || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Region</p>
                    <p className="text-sm text-foreground mt-0.5">{selectedProduct.applicable_regions || 'Global'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Status</p>
                    {isNonCompliant ? (
                      <StatusBadge status="RESTRICTED" />
                    ) : isPartiallyCompliant ? (
                      <StatusBadge status="WARNING" />
                    ) : isPending ? (
                      <StatusBadge status="UNDER_REVIEW" />
                    ) : (
                      <StatusBadge status="AUTHORIZED" />
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-4 text-sm">Select a product to view details</p>
              )}
            </CardContent>
          </Card>

          {/* COMPLIANCE BREAKDOWN */}
          <Card className="bg-surface shadow-sm border-border overflow-hidden">
            <CardHeader className="bg-muted/10 border-b p-5">
              <CardTitle className="text-sm flex items-center gap-2">
                <Scale className="w-4 h-4 text-primary" /> Compliance Breakdown
                {nonCompliantRules.length > 0 && (
                  <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-500 border border-red-500/20">
                    {nonCompliantRules.length} violation{nonCompliantRules.length !== 1 ? 's' : ''}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5">
              {nonCompliantRules.length > 0 ? (
                <div className="space-y-4">
                  {nonCompliantRules.map((c: any, idx: number) => (
                    <div key={idx} className={`p-4 rounded-xl border ${c.severity === 'CRITICAL' ? 'border-red-500/30 bg-red-500/5' : c.severity === 'HIGH' ? 'border-orange-500/30 bg-orange-500/5' : 'border-amber-500/30 bg-amber-500/5'}`}>
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-bold text-sm text-foreground">{c.regulationName || 'Regulation'} - {c.ruleName || 'Rule'}</span>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          c.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-600 border border-red-500/20' :
                          c.severity === 'HIGH' ? 'bg-orange-500/10 text-orange-600 border border-orange-500/20' :
                          'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                        }`}>{c.severity}</span>
                      </div>

                      {/* Analyst / Critic / Judge */}
                      <div className="space-y-2">
                        {c.analystFindings && (
                          <div className="p-2.5 bg-blue-500/5 border border-blue-500/15 rounded-lg">
                            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Analyst</span>
                            <p className="text-xs text-foreground mt-0.5">{c.analystFindings}</p>
                          </div>
                        )}
                        {c.criticValidation && (
                          <div className="p-2.5 bg-amber-500/5 border border-amber-500/15 rounded-lg">
                            <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Critic</span>
                            <p className="text-xs text-foreground mt-0.5">{c.criticValidation}</p>
                          </div>
                        )}
                        {c.judgeVerdict && (
                          <div className="p-2.5 bg-red-500/5 border border-red-500/15 rounded-lg">
                            <span className="text-[10px] font-bold text-red-600 uppercase tracking-wider">Judge Verdict</span>
                            <p className="text-xs text-foreground mt-0.5 font-medium">{c.judgeVerdict}</p>
                          </div>
                        )}
                      </div>

                      {c.engineeringFix && (
                        <div className="mt-2 p-2.5 bg-emerald-500/5 border border-emerald-500/15 rounded-lg">
                          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Fix Required</span>
                          <p className="text-xs text-emerald-700 mt-0.5 font-mono">{c.engineeringFix}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <ShieldCheck className="w-10 h-10 mx-auto mb-3 text-emerald-400" />
                  <p className="font-bold text-emerald-600 text-sm">No Compliance Issues</p>
                  <p className="text-xs text-muted-foreground mt-1">This product is cleared for sale across all applicable regulations.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* DECISION SUMMARY */}
          <Card className={`shadow-sm border-2 overflow-hidden ${
            hasCriticalViolations ? 'border-red-500/30 bg-red-500/5' :
            hasHighViolations ? 'border-amber-500/30 bg-amber-500/5' :
            'border-emerald-500/30 bg-emerald-500/5'
          }`}>
            <CardContent className="p-5">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  hasCriticalViolations ? 'bg-red-500/10' : hasHighViolations ? 'bg-amber-500/10' : 'bg-emerald-500/10'
                }`}>
                  {hasCriticalViolations ? <ShieldAlert className="w-6 h-6 text-red-500" /> :
                   hasHighViolations ? <AlertTriangle className="w-6 h-6 text-amber-500" /> :
                   <ShieldCheck className="w-6 h-6 text-emerald-500" />}
                </div>
                <div>
                  <p className={`font-black text-base ${hasCriticalViolations ? 'text-red-600' : hasHighViolations ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {hasCriticalViolations ? 'SALE BLOCKED' : hasHighViolations ? 'PROCEED WITH CAUTION' : 'SALE AUTHORIZED'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {hasCriticalViolations
                      ? `Blocked due to ${criticalViolations.length} CRITICAL violation(s): ${criticalViolations.map(v => v.regulation_name).join(', ')}`
                      : hasHighViolations
                      ? `${highViolations.length} HIGH-severity warning(s) detected. Review recommended before processing.`
                      : 'All compliance checks passed. Transaction is authorized.'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
