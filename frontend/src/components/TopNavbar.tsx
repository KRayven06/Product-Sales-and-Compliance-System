import React, { useState, useEffect, useRef } from 'react'
import { Shield, Bell, Search, Command, Package, ShoppingCart, ShieldAlert, X } from "lucide-react"
import { ThemeToggle } from "@/components/ThemeToggle"
import { NotificationDropdown } from "@/components/NotificationDropdown"
import { SearchInput } from '@/components/ui/search-input'
import { useRouter } from 'next/navigation'

export function TopNavbar({ user, logout, alertCount }: { user: any, logout: () => void, alertCount: number }) {
  const [notifOpen, setNotifOpen] = useState(false)
  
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
    <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-surface shrink-0">
      {/* Left Area (Empty now since Logo moved to Sidebar, but keeping a flex placeholder) */}
      <div className="w-10"></div>
      
      {/* Center Area: Global Search */}
      <div className="flex-1 flex justify-center max-w-2xl mx-auto px-4 relative" ref={searchRef}>
        <div className="relative w-full max-w-md group">
          <SearchInput
            placeholder="Search products, sales, compliance..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={handleSearchFocus}
            className={searchQuery ? 'pr-10' : ''}
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-full hover:bg-muted transition-colors z-10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          
          {/* Search Dropdown */}
          {isSearchFocused && searchQuery.trim() && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-popover border border-border rounded-xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 z-50 max-h-[70vh] overflow-y-auto">
              {!hasResults && allData ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Search className="w-8 h-8 mx-auto mb-3 opacity-20" />
                  <p className="text-sm font-medium">No results found for "{searchQuery}"</p>
                </div>
              ) : !allData ? (
                <div className="p-8 text-center text-muted-foreground">
                  <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-sm font-medium">Searching...</p>
                </div>
              ) : (
                <div className="py-2">
                  {searchResults.products.length > 0 && (
                    <div className="mb-2">
                      <div className="px-4 py-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest bg-muted/30">Products</div>
                      {searchResults.products.map(p => (
                        <button 
                          key={p.id} 
                          onClick={() => navigateTo(`/products?search=${encodeURIComponent(p.name)}`)}
                          className="w-full text-left px-4 py-2.5 hover:bg-muted/60 transition-colors flex items-center gap-3 group/item"
                        >
                          <div className="w-8 h-8 rounded bg-blue-500/10 flex items-center justify-center shrink-0 text-blue-500 group-hover/item:bg-blue-500 group-hover/item:text-white transition-colors">
                            <Package className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">{p.name}</p>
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
                          <div className="w-8 h-8 rounded bg-emerald-500/10 flex items-center justify-center shrink-0 text-emerald-500 group-hover/item:bg-emerald-500 group-hover/item:text-white transition-colors">
                            <ShoppingCart className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">Sale #{s.sale_id} <span className="text-emerald-500 ml-1">${s.total_amount}</span></p>
                            <p className="text-xs text-muted-foreground truncate">{s.products_sold} • {s.sale_region || 'Global'}</p>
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
          <NotificationDropdown isOpen={notifOpen} onClose={() => setNotifOpen(false)} />
        </div>

        <div className="w-px h-6 bg-border mx-1"></div>

        <div className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-muted transition-colors">
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
