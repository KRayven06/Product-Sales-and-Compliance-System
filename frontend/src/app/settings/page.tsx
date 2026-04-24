"use client"

import React, { useState } from 'react'
import { Settings, Shield, User, Bell, Database, Lock, Globe, Mail, Fingerprint, Save, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from '@/app/providers'
import { useToast } from "@/components/ui/toast"

type Tab = 'account' | 'notifications' | 'data' | 'rules'

export default function SettingsPage() {
  const { user, logout } = useAuth()
  const { success: toastSuccess, error: toastError } = useToast()
  const [activeTab, setActiveTab] = useState<Tab>('account')
  const [isSaving, setIsSaving] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  const handleSave = () => {
    setIsSaving(true)
    setTimeout(() => {
      setIsSaving(false)
      toastSuccess('Settings Saved', 'Your profile configuration has been updated.')
    }, 1000)
  }

  const handleReset = () => {
    setIsResetting(true)
    setTimeout(() => {
      setIsResetting(false)
      toastSuccess('Tokens Reset', 'All active sessions have been invalidated.')
      logout()
    }, 1500)
  }

  const tabs = [
    { id: 'account', label: 'Account Security', icon: User },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'data', label: 'Data Sources', icon: Database },
    { id: 'rules', label: 'Regional Rules', icon: Globe },
  ]

  return (
    <div className="container mx-auto max-w-5xl space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-foreground flex items-center gap-3">
            <Settings className="w-9 h-9 text-primary" /> Settings
          </h1>
          <p className="text-muted-foreground mt-2">Manage your governance preferences and system configuration.</p>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={isSaving}
          className="bg-primary hover:bg-primary/90 text-white font-bold px-6 h-11 rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98]"
        >
          {isSaving ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
          Save Changes
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Sidebar Tabs */}
        <div className="space-y-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as Tab)}
                className={`w-full text-left px-4 py-3 rounded-xl font-bold text-sm flex items-center gap-3 transition-all ${
                  isActive 
                    ? 'bg-primary/10 text-primary shadow-sm border border-primary/20' 
                    : 'text-slate-500 hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-slate-400'}`} />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Content */}
        <div className="md:col-span-2 space-y-6">
          {activeTab === 'account' && (
            <>
              <Card className="bg-card border-border shadow-sm overflow-hidden">
                <CardHeader className="bg-muted/10 border-b">
                  <CardTitle className="text-lg">Profile Information</CardTitle>
                  <CardDescription>Update your enterprise credentials and display name.</CardDescription>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  <div className="flex items-center gap-6">
                    <div className="relative group">
                      <div className="w-20 h-20 rounded-3xl bg-primary/10 border-2 border-dashed border-primary/30 flex items-center justify-center text-primary group-hover:bg-primary/20 transition-colors cursor-pointer">
                        <User className="w-10 h-10" />
                      </div>
                      <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-primary rounded-full flex items-center justify-center text-white border-2 border-background">
                        <Save className="w-3 h-3" />
                      </div>
                    </div>
                    <div className="flex-1 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Username</Label>
                          <Input defaultValue={user?.username} className="bg-muted/30" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Role</Label>
                          <Input value={user?.role} readOnly className="bg-muted/10 opacity-70 cursor-not-allowed font-bold text-emerald-500" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Enterprise Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <Input defaultValue={user?.email} className="bg-muted/30 pl-10" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border grid grid-cols-2 gap-6">
                    <div className="flex items-center gap-3 p-4 bg-blue-500/5 rounded-2xl border border-blue-500/10">
                      <Fingerprint className="w-6 h-6 text-blue-500" />
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none">Security Method</p>
                        <p className="text-sm font-bold text-foreground mt-1">Biometric / SQL Hash</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-4 bg-emerald-500/5 rounded-2xl border border-emerald-500/10">
                      <Shield className="w-6 h-6 text-emerald-500" />
                      <div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none">Compliance Clearance</p>
                        <p className="text-sm font-bold text-foreground mt-1">L4 Executive</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border shadow-sm overflow-hidden border-red-500/20">
                <CardHeader className="bg-red-500/5 border-b border-red-500/10">
                  <CardTitle className="text-red-500 flex items-center gap-2 text-lg">
                    <Lock className="w-5 h-5" /> Danger Zone
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                        <AlertCircle className="w-5 h-5 text-red-500" />
                      </div>
                      <div>
                        <p className="font-bold text-foreground">Reset Access Tokens</p>
                        <p className="text-xs text-muted-foreground mt-1 max-w-xs">This will immediately terminate all active sessions across all devices for security compliance.</p>
                      </div>
                    </div>
                    <Button 
                      variant="destructive" 
                      onClick={handleReset}
                      disabled={isResetting}
                      className="bg-red-500 hover:bg-red-600 font-bold px-6 h-10 rounded-xl shadow-lg shadow-red-500/20"
                    >
                      {isResetting ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Reset Now'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {activeTab === 'notifications' && (
            <Card className="bg-card border-border shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
               <CardHeader className="bg-muted/10 border-b">
                <CardTitle>Communication Preferences</CardTitle>
                <CardDescription>Configure how the system alerts you of compliance violations.</CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                {[
                  { title: 'Email Alerts', desc: 'Critical compliance violations daily digest', checked: true },
                  { title: 'SMS Notifications', desc: 'Instant alerts for high-severity blocks', checked: false },
                  { title: 'Browser Push', desc: 'Real-time dashboard update banners', checked: true },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl border border-border/50">
                    <div>
                      <p className="font-bold text-sm">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                    <div className={`w-10 h-5 rounded-full transition-colors cursor-pointer flex items-center px-1 ${item.checked ? 'bg-primary' : 'bg-slate-700'}`}>
                      <div className={`w-3.5 h-3.5 bg-white rounded-full transition-transform ${item.checked ? 'translate-x-5' : 'translate-x-0'}`} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {activeTab === 'data' && (
            <Card className="bg-card border-border shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
              <CardHeader className="bg-muted/10 border-b">
                <CardTitle>Enterprise Data Sync</CardTitle>
                <CardDescription>Managed connections to your upstream product databases.</CardDescription>
              </CardHeader>
              <CardContent className="p-12 text-center flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                </div>
                <div>
                  <p className="font-bold text-lg">Main SQL Engine Online</p>
                  <p className="text-sm text-muted-foreground">Last synchronized: 2 minutes ago</p>
                </div>
                <Button variant="outline" className="mt-2 h-10 px-6 rounded-xl font-bold border-emerald-500/20 text-emerald-600 hover:bg-emerald-500/5 transition-all">
                  <RefreshCw className="w-4 h-4 mr-2" /> Force Resync
                </Button>
              </CardContent>
            </Card>
          )}

          {activeTab === 'rules' && (
            <Card className="bg-card border-border shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
              <CardHeader className="bg-muted/10 border-b">
                <CardTitle>Regional Governance</CardTitle>
                <CardDescription>Activate or deactivate compliance sets based on geography.</CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                 <div className="space-y-4">
                    {['India (BIS/FSSAI)', 'Europe (CE/GDPR)', 'USA (FDA/FCC)', 'Southeast Asia (ASEAN)'].map((region, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-muted/10 border border-border rounded-xl">
                        <span className="font-bold text-sm flex items-center gap-2">
                          <Globe className="w-4 h-4 text-primary" /> {region}
                        </span>
                        <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Active</span>
                      </div>
                    ))}
                 </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
