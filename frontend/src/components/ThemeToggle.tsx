"use client"

import React from 'react'
import { Sun, Moon } from 'lucide-react'
import { useTheme } from '@/app/providers'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-full hover:bg-muted transition-all duration-300 text-muted-foreground hover:text-foreground relative group"
      aria-label="Toggle theme"
    >
      <div className="relative w-5 h-5 overflow-hidden">
        <div className={`absolute inset-0 transition-transform duration-500 ${theme === 'dark' ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'}`}>
          <Sun className="w-5 h-5 text-amber-400" />
        </div>
        <div className={`absolute inset-0 transition-transform duration-500 ${theme === 'light' ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}>
          <Moon className="w-5 h-5 text-slate-700" />
        </div>
      </div>
      <span className="sr-only">Toggle Theme</span>
    </button>
  )
}
