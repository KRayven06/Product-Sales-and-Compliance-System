"use client"

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from '@/app/providers'
import { User, Shield, Activity, Mail, Clock, ShieldAlert, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'

export default function ProfilePage() {
  const { user, logout } = useAuth()
  const router = useRouter()

  if (!user) return null

  if (user.isGuest) {
    return (
      <div className="container mx-auto max-w-4xl space-y-8 animate-in fade-in duration-500">
        <div className="flex items-center gap-3">
          <User className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Guest Profile</h1>
            <p className="text-sm text-muted-foreground">You are currently browsing the platform as a guest.</p>
          </div>
        </div>

        <Card className="bg-card shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-muted/10 border-b py-4">
            <CardTitle className="text-sm flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-amber-500" /> Guest Session Limits</CardTitle>
          </CardHeader>
          <CardContent className="p-8 flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center mb-2">
              <User className="w-8 h-8 text-amber-500" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Read-Only Access</h2>
            <p className="text-sm text-muted-foreground max-w-md">
              As a guest, you can explore the Aegis Compliance Platform, view dashboards, and read rules, but your changes and settings will not be saved.
            </p>
            <div className="pt-4 flex gap-4">
              <Button onClick={() => { logout(); router.push('/login'); }} className="gap-2 shadow-sm font-semibold">
                Sign In to Save Progress
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto max-w-4xl space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-3">
        <User className="w-8 h-8 text-primary" />
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">My Profile</h1>
          <p className="text-sm text-muted-foreground">Manage your personal information and activity</p>
        </div>
      </div>

      <Card className="bg-card shadow-sm border-border overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-4">
          <CardTitle className="text-sm flex items-center gap-2"><User className="w-4 h-4 text-primary" /> Personal Details</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-8 items-start md:items-center">
            <div className="w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 shrink-0 shadow-inner">
              <User className="w-12 h-12 text-primary" />
            </div>
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-6 w-full">
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5"><User className="w-3 h-3" /> Full Name</p>
                <p className="text-base font-bold text-foreground mt-1">{user.username || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5"><Mail className="w-3 h-3" /> Email Address</p>
                <p className="text-base font-bold text-foreground mt-1">{user.email || 'N/A'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5"><Shield className="w-3 h-3" /> Role & Permissions</p>
                <span className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  <Shield className="w-3 h-3" /> {user.role || 'User'}
                </span>
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5"><Clock className="w-3 h-3" /> Member Since</p>
                <p className="text-sm font-medium text-foreground mt-1.5">January 2026</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card shadow-sm border-border overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-4">
          <CardTitle className="text-sm flex items-center gap-2"><Activity className="w-4 h-4 text-primary" /> Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-4 text-sm">
              <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
              <p className="text-foreground flex-1">Approved regulation draft <span className="font-semibold">FDA Part 11</span></p>
              <p className="text-muted-foreground text-xs font-medium">2 hours ago</p>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div className="w-2 h-2 rounded-full bg-muted-foreground shrink-0" />
              <p className="text-foreground flex-1">Reviewed product <span className="font-semibold">PRD-8910</span></p>
              <p className="text-muted-foreground text-xs font-medium">1 day ago</p>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div className="w-2 h-2 rounded-full bg-muted-foreground shrink-0" />
              <p className="text-foreground flex-1">Logged in from new IP Address</p>
              <p className="text-muted-foreground text-xs font-medium">3 days ago</p>
            </div>
          </div>
        </CardContent>
      </Card>

    </div>
  )
}
