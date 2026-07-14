"use client"

import React, { createContext, useContext, useEffect, useState } from 'react'
import { ToastProvider } from "@/components/ui/toast"

type Theme = 'light' | 'dark'

interface AuthContextType {
  user: any | null
  login: (user: any) => void
  logout: () => void
  isAuthenticated: boolean
  isAdmin: boolean
}

interface ThemeContextType {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)
const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider')
  return context
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')
  const [user, setUser] = useState<any | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    // Theme initialization
    const savedTheme = localStorage.getItem('theme') as Theme | null
    if (savedTheme) {
      setTheme(savedTheme)
      document.documentElement.classList.toggle('dark', savedTheme === 'dark')
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark')
      document.documentElement.classList.add('dark')
    }

    // Auth initialization - use sessionStorage so login is required per session
    const savedUser = sessionStorage.getItem('user')
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser)
      setUser(parsedUser)
    }
    setIsInitialized(true)
  }, [])

  // Setup dynamic global fetch interceptor
  if (typeof window !== 'undefined' && !(window as any).__fetchIntercepted) {
    (window as any).__fetchIntercepted = true;
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      let [resource, config] = args;
      const savedUser = sessionStorage.getItem('user');
      let token = null;
      if (savedUser) {
        try { token = JSON.parse(savedUser).token; } catch (e) {}
      }
      
      if (token) {
        if (typeof resource === 'string' && resource.startsWith('/api/')) {
          config = config || {};
          config.headers = {
            ...config.headers,
            'Authorization': `Bearer ${token}`
          };
        } else if (resource instanceof Request && resource.url.includes('/api/')) {
          resource.headers.set('Authorization', `Bearer ${token}`);
        }
      }
      return originalFetch(resource, config);
    };
  }

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
    document.documentElement.classList.toggle('dark', newTheme === 'dark')
  }

  const login = (userData: any) => {
    setUser(userData)
    sessionStorage.setItem('user', JSON.stringify(userData))
  }

  const logout = () => {
    setUser(null)
    sessionStorage.removeItem('user')
    window.location.href = '/login'
  }

  if (!isInitialized) return null // Prevent flash of unauthenticated content

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <AuthContext.Provider value={{ 
        user, 
        login, 
        logout, 
        isAuthenticated: !!user,
        isAdmin: user?.role === 'Admin'
      }}>
        <ToastProvider>
          {children}
        </ToastProvider>
      </AuthContext.Provider>
    </ThemeContext.Provider>
  )
}
