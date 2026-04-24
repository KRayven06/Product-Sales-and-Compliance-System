"use client"

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, Plus, Loader2, CheckCircle2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function ProductsPage() {
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState<any[]>([])
  const [regions, setRegions] = useState<any[]>([])
  
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [regionId, setRegionId] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products')
      const data = await res.json()
      if (data.success) setProducts(data.data)
    } catch (err) {
      console.error(err)
    }
  }

  const fetchRegions = async () => {
    try {
      const res = await fetch('/api/regions')
      const data = await res.json()
      if (data.success) {
        setRegions(data.data)
        if (data.data.length > 0) setRegionId(data.data[0].region_id.toString())
      }
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    Promise.all([fetchProducts(), fetchRegions()]).then(() => setLoading(false))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !category) return

    setIsSubmitting(true)
    setSuccessMsg('')
    setErrorMsg('')

    try {
      const res = await fetch('/api/product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: name,
          description: category,
          price: 99.99, // default price for DBMS insert
          regionId: regionId ? parseInt(regionId) : undefined
        })
      })
      
      const data = await res.json()
      if (data.success) {
        setSuccessMsg(`Success! Product "${name}" was inserted.`)
        setName('')
        setCategory('')
        await fetchProducts() // Auto-refresh table without page reload
        
        setTimeout(() => setSuccessMsg(''), 5000)
      } else {
        setErrorMsg(data.error || 'Failed to insert product. Please check constraints.')
      }
    } catch (err: any) {
      console.error(err)
      setErrorMsg(err.message || 'Network error occurred while connecting to database.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) return <div className="p-8 text-center flex justify-center items-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl space-y-8">
      <div className="flex items-center gap-3">
        <Package className="w-8 h-8 text-primary"/> 
        <h1 className="text-3xl font-bold tracking-tight">Product Catalog</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* ADD PRODUCT FORM */}
        <div className="md:col-span-1">
          <Card className="glass-dark border-primary/20 sticky top-24">
            <CardHeader className="bg-muted/10 border-b">
              <CardTitle className="text-lg flex items-center gap-2"><Plus className="w-4 h-4"/> Add New Product</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Product Name</Label>
                  <Input id="name" placeholder="E.g., Quantum Processor" value={name} onChange={e => setName(e.target.value)} required />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Input id="category" placeholder="E.g., Hardware" value={category} onChange={e => setCategory(e.target.value)} required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="region">Target Region</Label>
                  <select 
                    id="region" 
                    value={regionId} 
                    onChange={e => setRegionId(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {regions.map(r => (
                      <option key={r.region_id} value={r.region_id}>{r.region_name}</option>
                    ))}
                  </select>
                </div>

                <Button type="submit" disabled={isSubmitting} className="w-full mt-4">
                  {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : 'Insert Product'}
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

        {/* PRODUCT TABLE */}
        <div className="md:col-span-2">
          <Card className="glass-dark border-border">
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted/30 text-muted-foreground text-xs uppercase">
                  <tr>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4">Region</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.map(p => (
                    <tr key={p.product_id} className="hover:bg-muted/20">
                      <td className="px-6 py-4 font-mono text-muted-foreground">#{p.product_id}</td>
                      <td className="px-6 py-4 font-bold text-primary">{p.product_name}</td>
                      <td className="px-6 py-4 text-muted-foreground">{p.description}</td>
                      <td className="px-6 py-4">
                        <span className="bg-secondary px-2 py-1 rounded text-xs">
                          {p.applicable_regions || 'None'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr><td colSpan={4} className="text-center py-8 text-muted-foreground">No products found.</td></tr>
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
