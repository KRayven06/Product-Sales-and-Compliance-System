import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import Link from 'next/link'
import { Shield, LayoutDashboard, Package, ShoppingCart, Activity, ShieldAlert } from "lucide-react"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "ComplyAI - Product Sales & Compliance Analysis",
  description: "Database-driven legal compliance system",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen bg-background antialiased text-foreground flex flex-col`}>
        <header className="px-6 h-16 flex items-center justify-between border-b bg-background/80 backdrop-blur-md sticky top-0 z-50">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" />
            <span className="font-bold text-lg tracking-tight">ComplyAI</span>
          </div>
          <nav className="flex gap-6 font-medium text-sm">
            <Link href="/" className="flex items-center gap-1 hover:text-primary transition-colors text-muted-foreground hover:text-foreground">
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </Link>
            <Link href="/products" className="flex items-center gap-1 hover:text-primary transition-colors text-muted-foreground hover:text-foreground">
              <Package className="w-4 h-4" /> Products
            </Link>
            <Link href="/sales" className="flex items-center gap-1 hover:text-primary transition-colors text-muted-foreground hover:text-foreground">
              <ShoppingCart className="w-4 h-4" /> Sales
            </Link>
            <Link href="/compliance" className="flex items-center gap-1 hover:text-primary transition-colors text-muted-foreground hover:text-foreground">
              <ShieldAlert className="w-4 h-4" /> Compliance
            </Link>
            <Link href="/audit" className="flex items-center gap-1 hover:text-primary transition-colors text-muted-foreground hover:text-foreground">
              <Activity className="w-4 h-4" /> Audit Logs
            </Link>
          </nav>
        </header>
        <main className="flex-1">
          {children}
        </main>
      </body>
    </html>
  )
}
