import React, { useEffect, useRef } from 'react'
import Link from 'next/link'
import { ShieldCheck, ShieldAlert, AlertTriangle, Clock, X, Check } from "lucide-react"

export function NotificationDropdown({ 
  isOpen, 
  onClose,
  alerts,
  loading,
  onMarkAsRead,
  onMarkAllAsRead
}: { 
  isOpen: boolean; 
  onClose: () => void;
  alerts: any[];
  loading: boolean;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null)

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
    <div ref={panelRef} className="absolute right-0 top-full mt-2 w-96 bg-surface border border-border rounded-xl shadow-xl z-[100] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/10">
        <span className="text-sm font-bold text-foreground">Compliance Alerts</span>
        <div className="flex items-center gap-2">
          {alerts.length > 0 && (
            <button onClick={onMarkAllAsRead} className="text-xs text-primary hover:underline font-medium px-2 py-1">
              Mark all read
            </button>
          )}
          <button onClick={onClose} className="p-1 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="max-h-[380px] overflow-y-auto divide-y divide-border">
        {loading ? (
          <div className="p-6 text-center text-sm text-muted-foreground">Loading alerts...</div>
        ) : alerts.length > 0 ? (
          alerts.map((a, idx) => (
            <Link key={idx} href={`/products/${a.product_id}`} onClick={onClose}
              className="flex items-start gap-3 p-4 hover:bg-muted/20 transition-colors group relative">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                a.severity === 'CRITICAL' ? 'bg-red-500/10' : 'bg-amber-500/10'
              }`}>
                {a.severity === 'CRITICAL'
                  ? <ShieldAlert className="w-4 h-4 text-red-500" />
                  : <AlertTriangle className="w-4 h-4 text-amber-500" />
                }
              </div>
              <div className="flex-1 min-w-0 pr-6">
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
                  {new Date(a.check_date || a.timestamp || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </p>
              </div>
              <button 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onMarkAsRead(a.product_id.toString());
                }}
                className="absolute right-4 top-4 p-1 rounded-md text-muted-foreground hover:text-primary hover:bg-muted transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                title="Mark as read"
              >
                <Check className="w-4 h-4" />
              </button>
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
        <div className="p-3 border-t border-border bg-muted/5 flex justify-center">
          <Link href="/compliance" onClick={onClose}
            className="text-xs text-primary hover:underline font-bold flex items-center justify-center gap-1">
            View All in Compliance Center
          </Link>
        </div>
      )}
    </div>
  )
}
