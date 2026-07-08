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
    <>
      <TopNavbar user={user} logout={logout} alertCount={alertCount} />

      <div className="flex flex-1">
        <Sidebar pathname={pathname} isAdmin={isAdmin} />
        <main className="flex-1 bg-background p-4 md:p-8">
          {children}
        </main>
      </div>
    </>
  )
}
