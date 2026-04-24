"use client"

import React, { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Shield, LayoutDashboard, Package, ShoppingCart, Activity, ShieldAlert, User, Bell, LogOut, Settings, AlertTriangle, ShieldCheck, X, Clock } from "lucide-react"
import { useAuth } from '@/app/providers'
import { ThemeToggle } from "@/components/ThemeToggle"

function NotificationDropdown({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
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
          // Get recent NON_COMPLIANT entries as notifications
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

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, logout, isAdmin } = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const [notifOpen, setNotifOpen] = useState(false)
  const [alertCount, setAlertCount] = useState(0)

  const isLoginPage = pathname === '/login'

  useEffect(() => {
    if (!isAuthenticated && !isLoginPage) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoginPage, router])

  // Fetch alert count on mount
  useEffect(() => {
    if (!isAuthenticated) return
    fetch('/api/compliance')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const count = d.data.filter((c: any) => c.status === 'NON_COMPLIANT').length
          setAlertCount(count)
        }
      })
      .catch(console.error)
  }, [isAuthenticated])

  if (isLoginPage) return <>{children}</>
  if (!isAuthenticated) return null

  return (
    <>
      {/* TOP NAVBAR */}
      <header className="h-16 flex items-center justify-between px-6 border-b bg-card sticky top-0 z-50 shrink-0 shadow-sm">
        <div className="flex items-center gap-2">
          <Shield className="w-7 h-7 text-primary" />
          <span className="font-extrabold text-xl tracking-tight text-primary">ComplyAI</span>
        </div>
        <div className="flex items-center gap-5">
          {/* NOTIFICATION BELL */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen(prev => !prev)}
              className="p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground hover:text-foreground relative"
            >
              <Bell className="w-5 h-5" />
              {alertCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[9px] font-bold rounded-full border-2 border-card px-1">
                  {alertCount > 99 ? '99+' : alertCount}
                </span>
              )}
            </button>
            <NotificationDropdown isOpen={notifOpen} onClose={() => setNotifOpen(false)} />
          </div>

          <ThemeToggle />

          <div className="flex items-center gap-3 pl-5 border-l border-border">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
              <User className="w-5 h-5" />
            </div>
            <div className="text-sm hidden sm:block mr-2">
              <p className="font-bold leading-none text-foreground">{user?.username || 'User'}</p>
              <p className="text-[10px] text-muted-foreground mt-1 font-medium uppercase tracking-wider">{user?.role || 'Guest'}</p>
            </div>
            <button 
              onClick={logout}
              className="p-2 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* LEFT SIDEBAR */}
        <aside className="w-64 border-r bg-card flex flex-col shrink-0 shadow-sm z-40 hidden md:flex sticky top-16 h-[calc(100vh-64px)]">
          <nav className="flex-1 px-4 py-8 space-y-1 overflow-y-auto">
            <div className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-4 px-4">Overview</div>
            <Link href="/" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-bold group mb-1 ${pathname === '/' ? 'bg-primary/10 text-primary shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
              <LayoutDashboard className={`w-5 h-5 transition-transform group-hover:scale-110 ${pathname === '/' ? 'text-primary' : 'text-muted-foreground'}`} /> Dashboard
            </Link>
            
            <div className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mt-8 mb-4 px-4">Operations</div>
            <Link href="/products" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-bold group mb-1 ${pathname.startsWith('/products') ? 'bg-primary/10 text-primary shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
              <Package className={`w-5 h-5 transition-transform group-hover:scale-110 ${pathname.startsWith('/products') ? 'text-primary' : 'text-muted-foreground'}`} /> Products
            </Link>
            <Link href="/sales" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-bold group mb-1 ${pathname.startsWith('/sales') ? 'bg-primary/10 text-primary shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
              <ShoppingCart className={`w-5 h-5 transition-transform group-hover:scale-110 ${pathname.startsWith('/sales') ? 'text-primary' : 'text-muted-foreground'}`} /> Sales
            </Link>
            
            <div className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mt-8 mb-4 px-4">Enforcement</div>
            <Link href="/compliance" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-bold group mb-1 ${pathname.startsWith('/compliance') ? 'bg-primary/10 text-primary shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
              <ShieldAlert className={`w-5 h-5 transition-transform group-hover:scale-110 ${pathname.startsWith('/compliance') ? 'text-primary' : 'text-muted-foreground'}`} /> Compliance
            </Link>
            {isAdmin && (
              <Link href="/audit" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-bold group mb-1 ${pathname.startsWith('/audit') ? 'bg-primary/10 text-primary shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
                <Activity className={`w-5 h-5 transition-transform group-hover:scale-110 ${pathname.startsWith('/audit') ? 'text-primary' : 'text-muted-foreground'}`} /> Audit Logs
              </Link>
            )}
          </nav>
          <div className="p-4 border-t border-border bg-muted/5 shrink-0">
            <Link 
              href="/settings" 
              className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] py-2 group justify-center transition-all ${
                pathname === '/settings' ? 'text-primary' : 'text-slate-400 hover:text-primary'
              }`}
            >
              <Settings className="w-3.5 h-3.5 group-hover:rotate-90 transition-transform duration-500" /> Settings
            </Link>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 bg-background p-4 md:p-8">
          {children}
        </main>
      </div>
    </>
  )
}
