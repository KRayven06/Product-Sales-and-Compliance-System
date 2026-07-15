"use client"

import React, { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/app/providers'
import { TopNavbar } from './TopNavbar'
import { Sidebar } from './Sidebar'

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, logout, isAdmin } = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const isLoginPage = pathname === '/login'
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    if (!isAuthenticated && !isLoginPage) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoginPage, router])

  if (isLoginPage) return <>{children}</>
  if (!isAuthenticated) return null

  return (
    <div className="flex h-screen overflow-hidden relative">
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden" 
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
      <Sidebar pathname={pathname} isAdmin={isAdmin} isMobileOpen={isMobileMenuOpen} closeMobile={() => setIsMobileMenuOpen(false)} />
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNavbar user={user} logout={logout} toggleMobileMenu={() => setIsMobileMenuOpen(true)} />
        
        <main className="flex-1 overflow-auto overscroll-none bg-background p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
