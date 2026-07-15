import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import Link from 'next/link'
import { Shield, LayoutDashboard, Package, ShoppingCart, Activity, ShieldAlert, User, Bell } from "lucide-react"
import { Providers } from './providers'
import { ThemeToggle } from "@/components/ThemeToggle"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Aegis Compliance",
  description: "Database-driven legal compliance system",
  icons: {
    icon: "/icon.svg",
  }
}

import { ClientLayout } from "@/components/ClientLayout"

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen bg-background antialiased text-foreground flex flex-col overscroll-none transition-colors duration-300`}>
        <Providers>
          <ClientLayout>
            {children}
          </ClientLayout>
        </Providers>
      </body>
    </html>
  )
}
