"use client"

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Settings, User, Sun, Moon, Shield, Database, Server, Clock, Monitor, Palette } from "lucide-react"
import { useAuth, useTheme } from '@/app/providers'
import { Button } from "@/components/ui/button"

export default function SettingsPage() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [systemInfo, setSystemInfo] = useState<any>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/analytics').then(r => r.json()),
    ]).then(([aData]) => {
      if (aData.success) setSystemInfo(aData.data)
    }).catch(console.error)
  }, [])

  return (
    <div className="container mx-auto max-w-4xl space-y-8">
      <div className="flex items-center gap-3">
        <Settings className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">Manage your account preferences and system configuration</p>
        </div>
      </div>

      {/* PROFILE */}
      <Card className="bg-card shadow-sm border-border overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-4">
          <CardTitle className="text-sm flex items-center gap-2"><User className="w-4 h-4 text-primary" /> Account Profile</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
              <User className="w-8 h-8 text-primary" />
            </div>
            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Username</p>
                  <p className="text-sm font-bold text-foreground mt-1">{user?.username || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Email</p>
                  <p className="text-sm font-bold text-foreground mt-1">{user?.email || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Role</p>
                  <span className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                    <Shield className="w-3 h-3" /> {user?.role || 'Guest'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* APPEARANCE */}
      <Card className="bg-card shadow-sm border-border overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-4">
          <CardTitle className="text-sm flex items-center gap-2"><Palette className="w-4 h-4 text-primary" /> Appearance</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-muted/20 flex items-center justify-center border border-border">
                {theme === 'dark' ? <Moon className="w-5 h-5 text-blue-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
              </div>
              <div>
                <p className="text-sm font-bold text-foreground">Theme</p>
                <p className="text-xs text-muted-foreground">Currently using <strong>{theme === 'dark' ? 'Dark' : 'Light'}</strong> mode</p>
              </div>
            </div>
            <Button onClick={toggleTheme} variant="outline" className="gap-2 shadow-sm">
              {theme === 'dark' ? <><Sun className="w-4 h-4" /> Switch to Light</> : <><Moon className="w-4 h-4" /> Switch to Dark</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* SYSTEM INFO */}
      <Card className="bg-card shadow-sm border-border overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-4">
          <CardTitle className="text-sm flex items-center gap-2"><Monitor className="w-4 h-4 text-primary" /> System Information</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-muted/10 rounded-lg">
                <Server className="w-5 h-5 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Backend</p>
                  <p className="text-sm font-bold text-foreground">Node.js / Express — Port 4000</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-muted/10 rounded-lg">
                <Database className="w-5 h-5 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Database</p>
                  <p className="text-sm font-bold text-foreground">MySQL 8.0</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-muted/10 rounded-lg">
                <Monitor className="w-5 h-5 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Frontend</p>
                  <p className="text-sm font-bold text-foreground">Next.js 15 / React 19 — Port 3000</p>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-muted/10 rounded-lg">
                <Shield className="w-5 h-5 text-muted-foreground shrink-0" />
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Compliance Engine</p>
                  <p className="text-sm font-bold text-foreground">3-Stage (Analyst / Critic / Judge)</p>
                </div>
              </div>
              {systemInfo && (
                <>
                  <div className="flex items-center gap-3 p-3 bg-muted/10 rounded-lg">
                    <Clock className="w-5 h-5 text-muted-foreground shrink-0" />
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Registered Products</p>
                      <p className="text-sm font-bold text-foreground">{systemInfo.totalProducts} products · {systemInfo.totalSales} sales</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-emerald-500/5 border border-emerald-500/15 rounded-lg">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">System Status</p>
                      <p className="text-sm font-bold text-emerald-600">All Services Operational</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
