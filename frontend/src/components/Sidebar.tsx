"use client"

import Link from 'next/link'

import React, { useState, useRef, useEffect } from 'react'
import { LayoutDashboard, Package, ShoppingCart, Activity, ShieldAlert, Settings, LogOut, User, Monitor, HelpCircle, PanelLeft, Shield, X } from "lucide-react"
import { useAuth } from "../app/providers"

export function Sidebar({ pathname, isAdmin, isMobileOpen, closeMobile }: { pathname: string, isAdmin: boolean, isMobileOpen?: boolean, closeMobile?: () => void }) {
  const { user, logout } = useAuth()
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleSidebar = () => setIsCollapsed(!isCollapsed);

  return (
    <aside 
      className={`fixed inset-y-0 left-0 md:relative border-r bg-surface flex flex-col shrink-0 z-50 h-full transition-transform duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${isMobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} ${isCollapsed ? 'md:w-[72px] w-[260px]' : 'w-[260px]'}`}
    >
      {/* Logo Section with Inline Toggle */}
      <div className={`h-16 flex items-center px-4 mb-2 shrink-0 ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
        <div className={`flex items-center gap-2 overflow-hidden transition-all duration-200 ${isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>
          <div className="flex items-center justify-center shrink-0 w-8 h-8">
            <Shield className="w-6 h-6 text-primary fill-primary" strokeWidth={1.5} />
          </div>
          <span className="font-semibold text-base tracking-tight whitespace-nowrap">Aegis Compliance</span>
        </div>
        <button 
          onClick={toggleSidebar}
          className="hidden md:flex w-8 h-8 items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-md transition-colors shrink-0"
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <PanelLeft className="w-5 h-5" strokeWidth={1.5} />
        </button>
        <button 
          onClick={closeMobile}
          className="md:hidden flex w-8 h-8 items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 rounded-md transition-colors shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 py-4 space-y-1 overflow-y-auto overflow-x-hidden px-3 scrollbar-hide">
        
        {/* OVERVIEW */}
        <div className={`transition-all duration-200 ${isCollapsed ? 'opacity-0 h-0 overflow-hidden mt-0 mb-0' : 'opacity-100 mt-2 mb-4'}`}>
          <div className="text-[11px] font-bold text-muted-foreground tracking-[0.15em] uppercase px-3">
            Overview
          </div>
        </div>
        <Link href="/" onClick={closeMobile} title={isCollapsed ? "Dashboard" : undefined} className={`flex items-center gap-3.5 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm font-medium group mb-2 ${pathname === '/' ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'}`}>
          <LayoutDashboard className="w-[20px] h-[20px] shrink-0" />
          <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${isCollapsed ? 'md:w-0 md:opacity-0 w-auto opacity-100' : 'w-auto opacity-100'}`}>Dashboard</span>
        </Link>
        
        {/* OPERATIONS */}
        <div className={`transition-all duration-200 ${isCollapsed ? 'opacity-0 h-0 overflow-hidden mt-0 mb-0' : 'opacity-100 mt-8 mb-4'}`}>
          <div className="h-px bg-border/40 mx-3 mb-6" />
          <div className="text-[11px] font-bold text-muted-foreground tracking-[0.15em] uppercase px-3">
            Operations
          </div>
        </div>
        <Link href="/products" onClick={closeMobile} title={isCollapsed ? "Products" : undefined} className={`flex items-center gap-3.5 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm font-medium group mb-1 ${pathname.startsWith('/products') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'}`}>
          <Package className="w-[20px] h-[20px] shrink-0" />
          <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${isCollapsed ? 'md:w-0 md:opacity-0 w-auto opacity-100' : 'w-auto opacity-100'}`}>Products</span>
        </Link>
        <Link href="/sales" onClick={closeMobile} title={isCollapsed ? "Sales" : undefined} className={`flex items-center gap-3.5 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm font-medium group mb-2 ${pathname.startsWith('/sales') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'}`}>
          <ShoppingCart className="w-[20px] h-[20px] shrink-0" />
          <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${isCollapsed ? 'md:w-0 md:opacity-0 w-auto opacity-100' : 'w-auto opacity-100'}`}>Sales</span>
        </Link>
        
        {/* ENFORCEMENT */}
        <div className={`transition-all duration-200 ${isCollapsed ? 'opacity-0 h-0 overflow-hidden mt-0 mb-0' : 'opacity-100 mt-8 mb-4'}`}>
          <div className="h-px bg-border/40 mx-3 mb-6" />
          <div className="text-[11px] font-bold text-muted-foreground tracking-[0.15em] uppercase px-3">
            Enforcement
          </div>
        </div>
        <Link href="/compliance" onClick={closeMobile} title={isCollapsed ? "Compliance" : undefined} className={`flex items-center gap-3.5 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm font-medium group mb-1 ${pathname.startsWith('/compliance') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'}`}>
          <ShieldAlert className="w-[20px] h-[20px] shrink-0" />
          <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${isCollapsed ? 'md:w-0 md:opacity-0 w-auto opacity-100' : 'w-auto opacity-100'}`}>Compliance</span>
        </Link>
        {isAdmin && (
          <Link href="/audit" onClick={closeMobile} title={isCollapsed ? "Audit Logs" : undefined} className={`flex items-center gap-3.5 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm font-medium group mb-2 ${pathname.startsWith('/audit') ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'}`}>
            <Activity className="w-[20px] h-[20px] shrink-0" />
            <span className={`transition-all duration-200 whitespace-nowrap overflow-hidden ${isCollapsed ? 'md:w-0 md:opacity-0 w-auto opacity-100' : 'w-auto opacity-100'}`}>Audit Logs</span>
          </Link>
        )}
      </nav>

      {/* User Profile / Settings Popup Area */}
      <div className="p-4 mt-auto border-t border-border bg-surface shrink-0 relative" ref={menuRef}>
        {/* Popup Menu */}
        {menuOpen && (
          <div className="absolute bottom-full left-4 right-4 mb-3 bg-popover border border-border rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200 z-50 min-w-[200px]">
            <div className="px-4 py-3 border-b border-border bg-muted/20">
              <p className="text-sm font-semibold text-foreground truncate">{user?.username || 'Guest User'}</p>
              <p className="text-xs text-muted-foreground truncate mt-0.5">{user?.email || 'Guest Session'}</p>
            </div>
            <div className="p-1.5">
              <Link href="/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <User className="w-4 h-4" /> Profile
              </Link>
              <Link href="/settings" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <Settings className="w-4 h-4" /> Settings
              </Link>
              <Link href="/help" onClick={() => setMenuOpen(false)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors text-left">
                <HelpCircle className="w-4 h-4" /> Help
              </Link>
            </div>
            <div className="p-1.5 border-t border-border">
              <button onClick={() => { setMenuOpen(false); logout(); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-md hover:bg-destructive/10 text-destructive transition-colors text-left">
                <LogOut className="w-4 h-4" /> Log out
              </button>
            </div>
          </div>
        )}

        {/* Profile Toggle Button */}
        <button 
          onClick={() => setMenuOpen(!menuOpen)}
          className={`w-full flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} p-2 -m-2 rounded-lg hover:bg-muted/60 transition-colors group focus:outline-none focus:ring-2 focus:ring-primary/20`}
          title={isCollapsed ? "User menu" : undefined}
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 overflow-hidden">
              <img src={`https://api.dicebear.com/7.x/notionists/svg?seed=Admin&backgroundColor=transparent`} alt="avatar" className="w-full h-full object-cover opacity-80" />
            </div>
            <div className={`text-left flex-1 min-w-0 transition-all duration-200 overflow-hidden ${isCollapsed ? 'md:w-0 md:opacity-0 w-auto opacity-100' : 'w-auto opacity-100'}`}>
              <p className="text-sm font-semibold text-foreground truncate whitespace-nowrap">{user?.username || 'Guest User'}</p>
              <p className="text-xs font-medium text-muted-foreground truncate whitespace-nowrap">{user?.role || 'Guest'}</p>
            </div>
          </div>
        </button>
      </div>
    </aside>
  )
}
