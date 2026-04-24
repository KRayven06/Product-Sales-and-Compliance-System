"use client"

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ShoppingCart, ArrowLeft, Loader2, CheckCircle2, XCircle, Calculator, AlertTriangle, ShieldCheck, ShieldAlert, Package, DollarSign, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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

  useEffect(() => {
    fetch('/api/products')
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          setProducts(data.data)
          if (data.data.length > 0) setProductId(data.data[0].product_id.toString())
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const selectedProduct = products.find(p => p.product_id.toString() === productId)
  const unitPrice = selectedProduct ? parseFloat(selectedProduct.price) : 0
  const qty = parseInt(quantity) || 0
  const totalAmount = unitPrice * qty

  const getDerivedStatus = (statusString: string) => {
    if (!statusString) return 'UNKNOWN'
    if (statusString.includes('NON_COMPLIANT')) return 'NON_COMPLIANT'
    if (statusString.includes('PENDING')) return 'PENDING'
    return 'COMPLIANT'
  }

  const selectedStatus = selectedProduct ? getDerivedStatus(selectedProduct.compliance_status) : 'UNKNOWN'
  const isNonCompliant = selectedStatus === 'NON_COMPLIANT'
  const isPending = selectedStatus === 'PENDING'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!productId || qty <= 0 || isNonCompliant) return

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
        setSuccessMsg(`Transaction #${data.data.saleId} recorded successfully!`)
        toastSuccess('Sale Recorded', `Transaction #${data.data.saleId} processed.`)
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
    <div className="container mx-auto max-w-5xl space-y-6">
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* MAIN FORM */}
        <Card className="lg:col-span-2 bg-card shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-muted/10 border-b p-6">
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="w-5 h-5 text-primary" /> Transaction Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* PRODUCT SELECT */}
              <div className="space-y-2">
                <Label htmlFor="product" className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Select Product</Label>
                <select
                  id="product"
                  value={productId}
                  onChange={e => { setProductId(e.target.value); setErrorMsg(''); setSuccessMsg('') }}
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:ring-1 focus:ring-primary"
                >
                  {products.map(p => (
                    <option key={p.product_id} value={p.product_id}>
                      {p.product_name} — ${parseFloat(p.price).toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              {/* COMPLIANCE BANNER */}
              {isNonCompliant && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-red-700">
                  <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">⛔ Compliance Blockage — Transaction Prohibited</p>
                    <p className="text-sm mt-1">This product has been flagged as <strong>NON_COMPLIANT</strong> by the DBMS rule engine. The sale is blocked until all regulatory violations are resolved.</p>
                  </div>
                </div>
              )}

              {isPending && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3 text-amber-700">
                  <Clock className="w-5 h-5 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">⚠️ Compliance Under Review</p>
                    <p className="text-sm mt-1">This product has <strong>PENDING</strong> compliance evaluations. The backend may block the transaction.</p>
                  </div>
                </div>
              )}

              {/* QUANTITY */}
              <div className="space-y-2">
                <Label htmlFor="quantity" className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={e => setQuantity(e.target.value)}
                  required
                  className="h-11 shadow-sm"
                />
              </div>

              {/* PRICE CALCULATOR */}
              <div className="p-6 bg-gradient-to-br from-muted/40 to-muted/20 border border-border rounded-xl">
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
                disabled={isSubmitting || isNonCompliant || qty <= 0}
                className={`w-full text-base h-12 shadow-sm ${isNonCompliant ? 'bg-red-100 text-red-400 cursor-not-allowed border border-red-200' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}`}
              >
                {isSubmitting ? (
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                ) : isNonCompliant ? (
                  '🚫 Blocked: Non-Compliant Product'
                ) : (
                  '✓ Confirm & Process Sale'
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

        {/* PRODUCT PREVIEW SIDEBAR */}
        <div className="space-y-6">
          <Card className="bg-card shadow-sm border-border overflow-hidden">
            <CardHeader className="bg-muted/10 border-b p-5">
              <CardTitle className="text-sm">Product Preview</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              {selectedProduct ? (
                <>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Name</p>
                    <p className="text-lg font-bold text-foreground mt-0.5">{selectedProduct.product_name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Description</p>
                    <p className="text-sm text-foreground mt-0.5">{selectedProduct.description || 'No description'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Price</p>
                    <p className="text-lg font-bold text-primary mt-0.5">${unitPrice.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Region</p>
                    <p className="text-sm text-foreground mt-0.5">{selectedProduct.applicable_regions || 'Global'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1.5">Compliance Status</p>
                    {isNonCompliant ? (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-200">
                        <ShieldAlert className="w-4 h-4 text-red-500" />
                        <span className="text-xs font-bold text-red-700 uppercase">Restricted</span>
                      </div>
                    ) : isPending ? (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200">
                        <Clock className="w-4 h-4 text-amber-500" />
                        <span className="text-xs font-bold text-amber-700 uppercase">Under Review</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200">
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        <span className="text-xs font-bold text-emerald-700 uppercase">Authorized</span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-center text-muted-foreground py-8 text-sm">Select a product</p>
              )}
            </CardContent>
          </Card>

          <div className="text-center text-[10px] text-muted-foreground uppercase tracking-widest font-semibold py-2">
            DBMS-Enforced Compliance Gate
          </div>
        </div>
      </div>
    </div>
  )
}
