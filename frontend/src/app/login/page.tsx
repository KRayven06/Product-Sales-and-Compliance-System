"use client"

import React, { useState, useEffect } from 'react'
import { Shield, Lock, Mail, Loader2, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/app/providers"
import { useRouter } from "next/navigation"
import { useToast } from "@/components/ui/toast"

export default function LoginPage() {
  const [email, setEmail] = useState('admin@complyai.com')
  const [password, setPassword] = useState('hashed_pw_admin1')
  const [loading, setLoading] = useState(false)
  const { login, isAuthenticated } = useAuth()
  const router = useRouter()
  const { success: toastSuccess, error: toastError } = useToast()

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/')
    }
  }, [isAuthenticated, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()

      if (data.success) {
        login(data.user)
        toastSuccess('Login Successful', `Welcome back, ${data.user.username}!`)
        router.push('/')
      } else {
        toastError('Login Failed', data.error || 'Invalid credentials')
      }
    } catch (err) {
      toastError('Error', 'Connection to authentication server failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 -left-20 w-96 h-96 bg-primary/20 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-0 -right-20 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px]" />

      <div className="w-full max-w-md p-8 relative z-10">
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4 border border-primary/20 shadow-2xl shadow-primary/20 group hover:scale-110 transition-transform">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white mb-2">ComplyAI</h1>
          <p className="text-slate-400 text-sm font-medium tracking-wide uppercase">Enterprise Governance Portal</p>
        </div>

        <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Work Email</Label>
              <div className="relative group">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-primary transition-colors" />
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="admin@complyai.com" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                  required 
                  className="bg-slate-950/50 border-white/5 pl-10 h-12 text-white focus:ring-primary focus:border-primary"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between ml-1">
                <Label htmlFor="password" className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Secret Key</Label>
                <button type="button" className="text-[10px] font-bold text-primary hover:underline uppercase tracking-widest">Forgot?</button>
              </div>
              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-primary transition-colors" />
                <Input 
                  id="password" 
                  type="password" 
                  placeholder="••••••••" 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  required 
                  className="bg-slate-950/50 border-white/5 pl-10 h-12 text-white focus:ring-primary focus:border-primary"
                />
              </div>
            </div>

            <Button 
              type="submit" 
              disabled={loading} 
              className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98]"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                <span className="flex items-center justify-center gap-2">
                  Sign In to ComplyAI <ArrowRight className="w-4 h-4" />
                </span>
              )}
            </Button>
          </form>

          <div className="mt-8 pt-8 border-t border-white/5 text-center">
            <p className="text-slate-500 text-xs font-medium">
              Protected by hardware-accelerated MySQL encryption
            </p>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-center gap-6">
          <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
            <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse" /> SQL Engine Active
          </div>
          <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
             Compliance v4.2.0
          </div>
        </div>
      </div>
    </div>
  )
}
