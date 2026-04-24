"use client"

import React, { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Shield, LayoutDashboard, Package, ShoppingCart, Activity, ShieldAlert, User, Bell, LogOut, Settings } from "lucide-react"
import { useAuth } from '@/app/providers'
import { ThemeToggle } from "@/components/ThemeToggle"

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, logout, isAdmin } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  const isLoginPage = pathname === '/login'

  useEffect(() => {
    if (!isAuthenticated && !isLoginPage) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoginPage, router])

  if (isLoginPage) return <>{children}</>
  if (!isAuthenticated) return null // Hide dashboard while redirecting

  return (
    <>
      {/* TOP NAVBAR - Sticky */}
      <header className="h-16 flex items-center justify-between px-6 border-b bg-card sticky top-0 z-50 shrink-0 shadow-sm">
        <div className="flex items-center gap-2">
          <Shield className="w-7 h-7 text-primary" />
          <span className="font-extrabold text-xl tracking-tight text-primary">ComplyAI</span>
        </div>
        <div className="flex items-center gap-5">
          <button className="p-2 rounded-full hover:bg-muted transition-colors text-muted-foreground hover:text-foreground relative">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-card"></span>
          </button>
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
        {/* LEFT SIDEBAR - Sticky */}
        <aside className="w-64 border-r bg-card flex flex-col shrink-0 shadow-sm z-40 hidden md:flex sticky top-16 h-[calc(100vh-64px)]">
          <nav className="flex-1 px-4 py-8 space-y-1 overflow-y-auto">
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4 px-4">Overview</div>
            <Link href="/" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-bold group mb-1 ${pathname === '/' ? 'bg-[#0f172a] text-blue-400 shadow-sm' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
              <LayoutDashboard className={`w-5 h-5 transition-transform group-hover:scale-110 ${pathname === '/' ? 'text-blue-400' : 'text-slate-400'}`} /> Dashboard
            </Link>
            
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-8 mb-4 px-4">Operations</div>
            <Link href="/products" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-bold group mb-1 ${pathname.startsWith('/products') ? 'bg-[#0f172a] text-blue-400 shadow-sm' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
              <Package className={`w-5 h-5 transition-transform group-hover:scale-110 ${pathname.startsWith('/products') ? 'text-blue-400' : 'text-slate-400'}`} /> Products
            </Link>
            <Link href="/sales" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-bold group mb-1 ${pathname.startsWith('/sales') ? 'bg-[#0f172a] text-blue-400 shadow-sm' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
              <ShoppingCart className={`w-5 h-5 transition-transform group-hover:scale-110 ${pathname.startsWith('/sales') ? 'text-blue-400' : 'text-slate-400'}`} /> Sales
            </Link>
            
            <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-8 mb-4 px-4">Enforcement</div>
            <Link href="/compliance" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-bold group mb-1 ${pathname.startsWith('/compliance') ? 'bg-[#0f172a] text-blue-400 shadow-sm' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
              <ShieldAlert className={`w-5 h-5 transition-transform group-hover:scale-110 ${pathname.startsWith('/compliance') ? 'text-blue-400' : 'text-slate-400'}`} /> Compliance
            </Link>
            {isAdmin && (
              <Link href="/audit" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-bold group mb-1 ${pathname.startsWith('/audit') ? 'bg-[#0f172a] text-blue-400 shadow-sm' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
                <Activity className={`w-5 h-5 transition-transform group-hover:scale-110 ${pathname.startsWith('/audit') ? 'text-blue-400' : 'text-slate-400'}`} /> Audit Logs
              </Link>
            )}
          </nav>
          <div className="p-4 border-t border-border bg-muted/5 shrink-0">
            <Link 
              href="/settings" 
              className="flex items-center gap-2 text-[10px] font-black text-slate-400 hover:text-primary transition-all justify-center uppercase tracking-[0.2em] py-2 group"
            >
              <Settings className="w-3.5 h-3.5 group-hover:rotate-90 transition-transform duration-500" /> Settings
            </Link>
          </div>
        </aside>

        {/* MAIN CONTENT AREA - Body Scroll */}
        <main className="flex-1 bg-background p-4 md:p-8">
          {children}
        </main>
      </div>
    </>
  )
}
