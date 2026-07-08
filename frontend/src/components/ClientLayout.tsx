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
  const [alertCount, setAlertCount] = useState(0)

  const isLoginPage = pathname === '/login'

  useEffect(() => {
    if (!isAuthenticated && !isLoginPage) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoginPage, router])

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
    <div className="flex h-screen overflow-hidden">
      <Sidebar pathname={pathname} isAdmin={isAdmin} />
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopNavbar user={user} logout={logout} alertCount={alertCount} />
        
        <main className="flex-1 overflow-auto bg-background p-4 md:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
