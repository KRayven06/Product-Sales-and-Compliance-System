"use client"

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { useAuth } from '@/app/providers'
import { User, Shield, Activity, Mail, Clock, ShieldAlert, LogOut, Edit2, Save, X, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/toast'

export default function ProfilePage() {
  const { user, login, logout } = useAuth()
  const router = useRouter()
  const { toast } = useToast()

  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    username: user?.username || '',
    email: user?.email || ''
  })

  if (!user) return null

  const handleSave = () => {
    // We update the local context/sessionStorage to simulate a backend update
    login({ ...user, username: formData.username, email: formData.email })
    setIsEditing(false)
    toast({
      title: "Profile Updated",
      description: "Your personal details have been saved successfully.",
      icon: <CheckCircle2 className="w-5 h-5 text-success" />
    })
  }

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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <User className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">My Profile</h1>
            <p className="text-sm text-muted-foreground">Manage your personal information and activity</p>
          </div>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => logout()}>
          <LogOut className="w-4 h-4" /> Sign Out
        </Button>
      </div>

      <Card className="bg-surface shadow-sm border-border overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-4 flex flex-row items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2"><User className="w-4 h-4 text-primary" /> Personal Details</CardTitle>
          {!isEditing ? (
            <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)} className="h-8 gap-2">
              <Edit2 className="w-3.5 h-3.5" /> Edit Profile
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => {
                setIsEditing(false)
                setFormData({ username: user.username, email: user.email })
              }} className="h-8 gap-2 text-muted-foreground">
                <X className="w-3.5 h-3.5" /> Cancel
              </Button>
              <Button size="sm" onClick={handleSave} className="h-8 gap-2 bg-primary">
                <Save className="w-3.5 h-3.5" /> Save Changes
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="p-8">
          <div className="flex flex-col md:flex-row gap-10 items-start">
            <div className="w-32 h-32 rounded-3xl bg-primary/10 flex items-center justify-center border-2 border-primary/20 shrink-0 shadow-inner relative overflow-hidden group">
              <User className="w-16 h-16 text-primary transition-transform group-hover:scale-110" />
            </div>
            
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-8 w-full mt-2">
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5 mb-2"><User className="w-3.5 h-3.5" /> Full Name</p>
                {isEditing ? (
                  <Input 
                    value={formData.username} 
                    onChange={e => setFormData({...formData, username: e.target.value})}
                    className="max-w-xs font-medium"
                  />
                ) : (
                  <p className="text-lg font-bold text-foreground">{user.username || 'N/A'}</p>
                )}
              </div>
              
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5 mb-2"><Mail className="w-3.5 h-3.5" /> Email Address</p>
                {isEditing ? (
                  <Input 
                    value={formData.email} 
                    onChange={e => setFormData({...formData, email: e.target.value})}
                    className="max-w-xs font-medium"
                    type="email"
                  />
                ) : (
                  <p className="text-lg font-bold text-foreground">{user.email || 'N/A'}</p>
                )}
              </div>
              
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5 mb-2"><Shield className="w-3.5 h-3.5" /> Role & Permissions</p>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  <Shield className="w-3.5 h-3.5" /> {user.role || 'User'}
                </span>
                {isEditing && <p className="text-[10px] text-muted-foreground mt-2 italic">Roles cannot be changed by the user.</p>}
              </div>
              
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1.5 mb-2"><Clock className="w-3.5 h-3.5" /> Member Since</p>
                <p className="text-base font-medium text-foreground">January 2026</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-surface shadow-sm border-border overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-4">
          <CardTitle className="text-sm flex items-center gap-2"><Activity className="w-4 h-4 text-primary" /> Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/30">
            <div className="flex items-center gap-6 p-6 hover:bg-muted/5 transition-colors">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-foreground text-sm font-medium">Approved regulation draft <span className="font-bold">FDA Part 11</span></p>
                <p className="text-muted-foreground text-xs mt-1">2 hours ago</p>
              </div>
            </div>
            <div className="flex items-center gap-6 p-6 hover:bg-muted/5 transition-colors">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-foreground text-sm font-medium">Reviewed product compliance for <span className="font-bold">PRD-8910</span></p>
                <p className="text-muted-foreground text-xs mt-1">1 day ago</p>
              </div>
            </div>
            <div className="flex items-center gap-6 p-6 hover:bg-muted/5 transition-colors">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-foreground text-sm font-medium">Logged in from new IP Address</p>
                <p className="text-muted-foreground text-xs mt-1">3 days ago</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

    </div>
  )
}
