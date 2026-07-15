import React, { useState, useEffect, useRef } from 'react'
import { Shield, Bell, Search, Command, Package, ShoppingCart, ShieldAlert, X, Menu } from "lucide-react"
import { NotificationDropdown } from "@/components/NotificationDropdown"
import { SearchInput } from '@/components/ui/search-input'
import { useRouter } from 'next/navigation'

export function TopNavbar({ user, logout, toggleMobileMenu }: { user: any, logout: () => void, toggleMobileMenu?: () => void }) {
  const [notifOpen, setNotifOpen] = useState(false)
  const [alerts, setAlerts] = useState<any[]>([])
  const [readAlerts, setReadAlerts] = useState<Set<string>>(new Set())
  const [loadingAlerts, setLoadingAlerts] = useState(true)

  useEffect(() => {
    const read = localStorage.getItem('readAlerts')
    if (read) setReadAlerts(new Set(JSON.parse(read)))

    setLoadingAlerts(true)
    fetch('/api/compliance')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          const violations = d.data.filter((c: any) => c.status === 'NON_COMPLIANT').slice(0, 8)
          setAlerts(violations)
        }
      })
      .catch(console.error)
      .finally(() => setLoadingAlerts(false))
  }, [])

  const markAsRead = (productId: string) => {
    setReadAlerts(prev => {
      const next = new Set(prev)
      next.add(productId.toString())
      localStorage.setItem('readAlerts', JSON.stringify(Array.from(next)))
      return next
    })
  }

  const markAllAsRead = () => {
    const allIds = alerts.map(a => a.product_id.toString())
    setReadAlerts(prev => {
      const next = new Set([...prev, ...allIds])
      localStorage.setItem('readAlerts', JSON.stringify(Array.from(next)))
      return next
    })
  }

  const unreadAlerts = alerts.filter(a => !readAlerts.has(a.product_id.toString()))
  const alertCount = unreadAlerts.length

  // Global Search State
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [searchResults, setSearchResults] = useState<{ products: any[], sales: any[], compliance: any[] }>({ products: [], sales: [], compliance: [] })
  const [allData, setAllData] = useState<{ products: any[], sales: any[], compliance: any[] } | null>(null)
  const searchRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  // Close search on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Fetch all data for client-side search (on first focus)
  const handleSearchFocus = async () => {
    setIsSearchFocused(true)
    if (allData) return;
    
    try {
      const [pRes, sRes, cRes] = await Promise.all([
        fetch('/api/products').then(r => r.json()),
        fetch('/api/sales').then(r => r.json()),
        fetch('/api/compliance').then(r => r.json())
      ])
      
      setAllData({
        products: pRes.success ? pRes.data : [],
        sales: sRes.success ? sRes.data : [],
        compliance: cRes.success ? cRes.data : []
      })
    } catch (err) {
      console.error("Failed to fetch global search data", err)
    }
  }

  // Filter data when query changes
  useEffect(() => {
    if (!allData || !searchQuery.trim()) {
      setSearchResults({ products: [], sales: [], compliance: [] })
      return
    }
    
    const query = searchQuery.toLowerCase()
    
    const matchedProducts = allData.products.filter(p => 
      (p.name && p.name.toLowerCase().includes(query)) || 
      (p.category && p.category.toLowerCase().includes(query)) ||
      (p.sku && p.sku.toLowerCase().includes(query))
    ).slice(0, 4) // limit to 4
    
    const matchedSales = allData.sales.filter(s => 
      String(s.sale_id).includes(query) || 
      (s.products_sold && s.products_sold.toLowerCase().includes(query)) ||
      (s.sale_region && s.sale_region.toLowerCase().includes(query))
    ).slice(0, 4)
    
    const matchedCompliance = allData.compliance.filter(c => 
      (c.product_name && c.product_name.toLowerCase().includes(query)) ||
      (c.regulation_name && c.regulation_name.toLowerCase().includes(query)) ||
      (c.rule_name && c.rule_name.toLowerCase().includes(query))
    ).slice(0, 4)
    
    setSearchResults({
      products: matchedProducts,
      sales: matchedSales,
      compliance: matchedCompliance
    })
  }, [searchQuery, allData])

  const navigateTo = (path: string) => {
    setIsSearchFocused(false)
    setSearchQuery('')
    router.push(path)
  }

  const hasResults = searchResults.products.length > 0 || searchResults.sales.length > 0 || searchResults.compliance.length > 0

  return (
    <header className="h-16 flex items-center justify-between px-4 md:px-6 border-b border-border bg-surface shrink-0">
      {/* Left Area: Mobile Hamburger */}
      <div className="w-10 md:hidden flex items-center">
        <button onClick={toggleMobileMenu} className="text-muted-foreground hover:text-foreground p-1 -ml-1">
          <Menu className="w-6 h-6" />
        </button>
      </div>
      <div className="w-10 hidden md:block"></div>
      
      {/* Center Area: Global Search */}
      <div className="flex-1 flex justify-center max-w-2xl mx-auto px-4 relative" ref={searchRef}>
        <div className="w-full max-w-lg relative group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
            <Search className="w-4 h-4" />
          </div>
          <SearchInput
            placeholder="Search products, compliance rules, sales"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={handleSearchFocus}
            className="w-full pl-10 pr-4 py-2 bg-muted/30 border-border hover:bg-muted/50 focus:bg-background focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all rounded-full text-sm"
          />
          
          {/* Search Dropdown */}
          {isSearchFocused && (searchQuery.trim() !== '') && (
            <div className="absolute top-full mt-2 w-full bg-surface border border-border rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
              {allData === null ? (
                <div className="p-4 text-center text-sm text-muted-foreground">Loading...</div>
              ) : !hasResults ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-medium text-foreground">No results found for "{searchQuery}"</p>
                  <p className="text-xs text-muted-foreground mt-1">Try a different search term</p>
                </div>
              ) : (
                <div className="max-h-[70vh] overflow-y-auto py-2">
                  {searchResults.products.length > 0 && (
                    <div className="mb-2">
                      <div className="px-4 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-muted/30">Products</div>
                      {searchResults.products.map(p => (
                        <button 
                          key={p.product_id} 
                          onClick={() => navigateTo(`/products/${p.product_id}`)}
                          className="w-full text-left px-4 py-2.5 hover:bg-muted/60 transition-colors flex items-center gap-3 group/item"
                        >
                          <div className="w-8 h-8 rounded bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover/item:bg-primary group-hover/item:text-white transition-colors">
                            <Package className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">{p.name || p.product_name}</p>
                            <p className="text-xs text-muted-foreground truncate">{p.category} • {p.sku}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.sales.length > 0 && (
                    <div className="mb-2">
                      <div className="px-4 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-muted/30">Sales</div>
                      {searchResults.sales.map(s => (
                        <button 
                          key={s.sale_id} 
                          onClick={() => navigateTo(`/sales`)}
                          className="w-full text-left px-4 py-2.5 hover:bg-muted/60 transition-colors flex items-center gap-3 group/item"
                        >
                          <div className="w-8 h-8 rounded bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 group-hover/item:bg-emerald-500 group-hover/item:text-white transition-colors">
                            <ShoppingCart className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">Sale #{s.sale_id}</p>
                            <p className="text-xs text-muted-foreground truncate">{s.products_sold} • {s.sale_region}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.compliance.length > 0 && (
                    <div>
                      <div className="px-4 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-muted/30">Compliance</div>
                      {searchResults.compliance.map(c => (
                        <button 
                          key={c.compliance_id || c.product_name + c.regulation_name} 
                          onClick={() => navigateTo(`/compliance`)}
                          className="w-full text-left px-4 py-2.5 hover:bg-muted/60 transition-colors flex items-center gap-3 group/item"
                        >
                          <div className={`w-8 h-8 rounded flex items-center justify-center shrink-0 transition-colors ${c.status === 'NON_COMPLIANT' ? 'bg-destructive/10 text-destructive group-hover/item:bg-destructive group-hover/item:text-white' : 'bg-success/10 text-success group-hover/item:bg-success group-hover/item:text-white'}`}>
                            <ShieldAlert className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">{c.regulation_name}</p>
                            <p className="text-xs text-muted-foreground truncate">{c.product_name} • {c.rule_name || c.status}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Area: Actions */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <button
            onClick={() => setNotifOpen(prev => !prev)}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-muted transition-colors text-muted-foreground hover:text-foreground relative focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <Bell className="w-5 h-5" />
            {alertCount > 0 && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-destructive rounded-full border-2 border-surface animate-pulse"></span>
            )}
          </button>
          <NotificationDropdown 
            isOpen={notifOpen} 
            onClose={() => setNotifOpen(false)} 
            alerts={unreadAlerts}
            loading={loadingAlerts}
            onMarkAsRead={markAsRead}
            onMarkAllAsRead={markAllAsRead}
          />
        </div>
      </div>
    </header>
  )
}
