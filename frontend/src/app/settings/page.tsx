"use client"

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Settings, User, Sun, Moon, Shield, Database, Server, Clock, Monitor, Palette, Bell, Lock } from "lucide-react"
import { useAuth, useTheme } from '@/app/providers'
import { Button } from "@/components/ui/button"
import Link from "next/link"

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
      <Card className="bg-surface shadow-sm border-border overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-4">
          <CardTitle className="text-sm flex items-center gap-2"><User className="w-4 h-4 text-primary" /> Account Profile</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-foreground">Manage Your Profile</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-md">
                Your personal information, recent activity, and profile settings have been moved to a dedicated page. You can edit your details there.
              </p>
            </div>
            <Link href="/profile">
              <Button variant="outline" className="gap-2 text-sm shadow-sm">
                <User className="w-4 h-4" /> Go to Profile
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* APPEARANCE */}
      <Card className="bg-surface shadow-sm border-border overflow-hidden">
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

      {/* SECURITY */}
      <Card className="bg-surface shadow-sm border-border overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-4 flex flex-row items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2"><Lock className="w-4 h-4 text-primary" /> Security & Access</CardTitle>
          {user?.isGuest && (
            <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
              Disabled for Guests
            </span>
          )}
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-bold ${user?.isGuest ? 'text-muted-foreground' : 'text-foreground'}`}>Change Password</p>
                <p className="text-xs text-muted-foreground mt-1">Update your password to keep your account secure.</p>
              </div>
              <Button 
                variant="outline" 
                className="text-xs font-medium"
                disabled={user?.isGuest}
                title={user?.isGuest ? "Not available in guest mode" : undefined}
              >
                Update Password
              </Button>
            </div>
            <div className="h-px bg-border w-full"></div>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm font-bold ${user?.isGuest ? 'text-muted-foreground' : 'text-foreground'}`}>Delete Account</p>
                <p className="text-xs text-muted-foreground mt-1">Permanently remove your account and all associated data.</p>
              </div>
              <Button 
                variant="destructive" 
                className="text-xs font-medium"
                disabled={user?.isGuest}
                title={user?.isGuest ? "Not available in guest mode" : undefined}
              >
                Delete Account
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
