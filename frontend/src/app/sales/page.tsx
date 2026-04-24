"use client"

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ShoppingCart, Plus, Loader2, CheckCircle2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function SalesPage() {
  const [loading, setLoading] = useState(true)
  const [sales, setSales] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const fetchSales = async () => {
    try {
      const res = await fetch('/api/sales')
      const data = await res.json()
      if (data.success) setSales(data.data)
    } catch (err) {
      console.error(err)
    }
  }

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products')
      const data = await res.json()
      if (data.success) {
        setProducts(data.data)
        if (data.data.length > 0) setProductId(data.data[0].product_id.toString())
      }
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    Promise.all([fetchSales(), fetchProducts()]).then(() => setLoading(false))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!productId || !quantity) return

    setIsSubmitting(true)
    setSuccessMsg('')
    setErrorMsg('')

    try {
      const res = await fetch('/api/sale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 2, // Hardcoded valid User ID for demo
          regionId: 1, // Hardcoded valid Region ID for demo
          products: [{ productId: parseInt(productId), quantity: parseInt(quantity) }]
        })
      })
      
      const data = await res.json()
      if (data.success) {
        setSuccessMsg(`Success! Sale was securely processed using SQL Transactions.`)
        setQuantity('1')
        await fetchSales() // Refresh table dynamically
        
        setTimeout(() => setSuccessMsg(''), 5000)
      } else {
        // Render exact backend error (e.g. Quantity <= 0 DB Trigger Error)
        setErrorMsg(data.error || 'Failed to process sale transaction.')
      }
    } catch (err: any) {
      console.error(err)
      setErrorMsg(err.message || 'Network error occurred during transaction.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) return <div className="p-8 text-center flex justify-center items-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl space-y-8">
      <div className="flex items-center gap-3">
        <ShoppingCart className="w-8 h-8 text-primary"/> 
        <h1 className="text-3xl font-bold tracking-tight">Sales Ledger</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* ADD SALE FORM */}
        <div className="md:col-span-1">
          <Card className="glass-dark border-primary/20 sticky top-24">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="text-lg flex items-center gap-2"><Plus className="w-4 h-4"/> Record New Sale</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="product">Product</Label>
                  <select 
                    id="product" 
                    value={productId} 
                    onChange={e => setProductId(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {products.map(p => (
                      <option key={p.product_id} value={p.product_id}>
                        {p.product_name} (${parseFloat(p.price).toFixed(2)})
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input id="quantity" type="number" min="1" placeholder="E.g., 5" value={quantity} onChange={e => setQuantity(e.target.value)} required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input id="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} readOnly className="text-muted-foreground bg-muted/30" />
                </div>

                <Button type="submit" disabled={isSubmitting} className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700">
                  {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : 'Process Sale Transaction'}
                </Button>

                {successMsg && (
                  <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-md flex items-start gap-2 text-emerald-500 text-sm">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                    <p>{successMsg}</p>
                  </div>
                )}

                {errorMsg && (
                  <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-md flex items-start gap-2 text-red-500 text-sm">
                    <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <p>{errorMsg}</p>
                  </div>
                )}
              </form>
            </CardContent>
          </Card>
        </div>

        {/* SALES TABLE */}
        <div className="md:col-span-2">
          <Card className="glass-dark border-border">
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/30 text-muted-foreground text-xs uppercase">
                  <tr>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Products (Qty)</th>
                    <th className="px-6 py-4">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sales.map(s => (
                    <tr key={s.sale_id} className="hover:bg-muted/20">
                      <td className="px-6 py-4 font-mono text-muted-foreground">#{s.sale_id}</td>
                      <td className="px-6 py-4 text-muted-foreground">{new Date(s.sale_date).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-primary font-medium">{s.products_sold}</td>
                      <td className="px-6 py-4 font-bold text-emerald-500">${parseFloat(s.total_amount).toFixed(2)}</td>
                    </tr>
                  ))}
                  {sales.length === 0 && (
                    <tr><td colSpan={4} className="text-center py-8 text-muted-foreground">No sales found.</td></tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
