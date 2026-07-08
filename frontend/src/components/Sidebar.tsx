import React from 'react'
import Link from 'next/link'
import { LayoutDashboard, Package, ShoppingCart, Activity, ShieldAlert, Settings } from "lucide-react"

export function Sidebar({ pathname, isAdmin }: { pathname: string, isAdmin: boolean }) {
  return (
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
  )
}
