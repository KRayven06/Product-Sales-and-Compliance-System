"use client"

import React, { useEffect, useState } from 'react'
import { Card, CardContent } from "@/components/ui/card"
import { ShieldAlert, Loader2 } from "lucide-react"

export default function CompliancePage() {
  const [loading, setLoading] = useState(true)
  const [compliance, setCompliance] = useState<any[]>([])

  useEffect(() => {
    fetch('/api/compliance')
      .then(res => res.json())
      .then(data => {
        if (data.success) setCompliance(data.data)
        setLoading(false)
      })
      .catch(err => {
        console.error(err)
        setLoading(false)
      })
  }, [])

  if (loading) return <div className="p-8 text-center flex justify-center items-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl space-y-8">
      <div className="flex items-center gap-3 mb-6">
        <ShieldAlert className="w-8 h-8 text-primary"/> 
        <h1 className="text-3xl font-bold tracking-tight">Compliance Tracking Dashboard</h1>
      </div>

      <Card className="glass-dark border-border shadow-2xl">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/30 text-muted-foreground text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-semibold">Product Name</th>
                <th className="px-6 py-4 font-semibold">Regulation Name</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Checked Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {compliance.map(c => {
                // Determine color coding based on SQL ENUM
                let badgeColor = 'bg-gray-500/20 text-gray-500 border-gray-500/30'
                if (c.status === 'COMPLIANT') badgeColor = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                if (c.status === 'NON_COMPLIANT') badgeColor = 'bg-red-500/20 text-red-400 border-red-500/30'
                if (c.status === 'PENDING') badgeColor = 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'

                return (
                  <tr key={c.compliance_id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-6 py-5 font-bold text-foreground">{c.product_name}</td>
                    <td className="px-6 py-5 text-muted-foreground">{c.regulation_name}</td>
                    <td className="px-6 py-5">
                      <span className={`px-3 py-1.5 rounded-full text-xs font-bold border ${badgeColor}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-muted-foreground font-mono text-xs">
                      {new Date(c.check_date).toLocaleString()}
                    </td>
                  </tr>
                )
              })}
              {compliance.length === 0 && (
                <tr><td colSpan={4} className="text-center py-12 text-muted-foreground">No compliance records found in the database.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
