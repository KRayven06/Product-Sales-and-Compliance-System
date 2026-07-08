import React, { useState } from 'react'
import { Shield, User, Bell, LogOut } from "lucide-react"
import { ThemeToggle } from "@/components/ThemeToggle"
import { NotificationDropdown } from "@/components/NotificationDropdown"

export function TopNavbar({ user, logout, alertCount }: { user: any, logout: () => void, alertCount: number }) {
  const [notifOpen, setNotifOpen] = useState(false)

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b bg-card sticky top-0 z-50 shrink-0 shadow-sm">
      <div className="flex items-center gap-2">
        <Shield className="w-7 h-7 text-primary" />
        <span className="font-extrabold text-xl tracking-tight text-primary">ComplyAI</span>
      </div>
      <div className="flex items-center gap-5">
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
  )
}
