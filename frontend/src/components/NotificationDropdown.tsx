import React, { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { ShieldCheck, ShieldAlert, AlertTriangle, Clock, X } from "lucide-react"

export function NotificationDropdown({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [alerts, setAlerts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    setLoading(true)
    fetch('/api/compliance')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const violations = d.data
            .filter((c: any) => c.status === 'NON_COMPLIANT')
            .slice(0, 8)
          setAlerts(violations)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div ref={panelRef} className="absolute right-0 top-full mt-2 w-96 bg-card border border-border rounded-xl shadow-xl z-[100] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/10">
        <span className="text-sm font-bold text-foreground">Compliance Alerts</span>
        <button onClick={onClose} className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="max-h-[380px] overflow-y-auto divide-y divide-border">
        {loading ? (
          <div className="p-6 text-center text-sm text-muted-foreground">Loading alerts...</div>
        ) : alerts.length > 0 ? (
          alerts.map((a, idx) => (
            <Link key={idx} href={`/products/${a.product_id}`} onClick={onClose}
              className="flex items-start gap-3 p-4 hover:bg-muted/20 transition-colors group">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                a.severity === 'CRITICAL' ? 'bg-red-500/10' : 'bg-amber-500/10'
              }`}>
                {a.severity === 'CRITICAL'
                  ? <ShieldAlert className="w-4 h-4 text-red-500" />
                  : <AlertTriangle className="w-4 h-4 text-amber-500" />
                }
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">
                    {a.product_name}
                  </p>
                  <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                    a.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-600' : 'bg-amber-500/10 text-amber-600'
                  }`}>{a.severity}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{a.regulation_name}</p>
                <p className="text-[10px] text-muted-foreground/60 flex items-center gap-1 mt-1">
                  <Clock className="w-3 h-3" />
                  {new Date(a.check_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              </div>
            </Link>
          ))
        ) : (
          <div className="p-8 text-center">
            <ShieldCheck className="w-8 h-8 mx-auto mb-2 text-emerald-400" />
            <p className="text-sm font-semibold text-emerald-600">No active alerts</p>
            <p className="text-xs text-muted-foreground mt-1">All products are compliant</p>
          </div>
        )}
      </div>
      {alerts.length > 0 && (
        <div className="p-3 border-t border-border bg-muted/5">
          <Link href="/compliance" onClick={onClose}
            className="text-xs text-primary hover:underline font-bold flex items-center justify-center gap-1">
            View All in Compliance Center
          </Link>
        </div>
      )}
    </div>
  )
}
