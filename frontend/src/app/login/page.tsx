"use client"

import React, { useState, useEffect } from 'react'
import { Shield, Lock, Mail, Loader2, ArrowRight, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/app/providers"
import { useRouter } from "next/navigation"
import { useToast } from "@/components/ui/toast"

export default function LoginPage() {
  const [isLoginMode, setIsLoginMode] = useState(true)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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

    const endpoint = isLoginMode ? '/api/login' : '/api/register'
    const body = isLoginMode 
      ? { email, password } 
      : { username, email, password }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      const data = await res.json()

      if (data.success) {
        login(data.user)
        toastSuccess(isLoginMode ? 'Login Successful' : 'Account Created', `Welcome, ${data.user.username}!`)
        router.push('/')
      } else {
        toastError(isLoginMode ? 'Login Failed' : 'Registration Failed', data.error || 'Something went wrong')
      }
    } catch (err) {
      toastError('Error', 'Connection to authentication server failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 -left-20 w-96 h-96 bg-primary/20 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-0 -right-20 w-96 h-96 bg-primary/10 rounded-full blur-[120px]" />

      <div className="w-full max-w-md p-8 relative z-10">
        <div className="flex flex-col items-center mb-10">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4 border border-primary/20 shadow-2xl shadow-primary/20 group hover:scale-110 transition-transform">
            <Shield className="w-8 h-8 text-primary fill-primary" />
          </div>
          <h1 className="text-4xl font-black tracking-tight text-foreground mb-2 text-center">Aegis Compliance</h1>
          <p className="text-muted-foreground text-sm font-medium text-center">Automated Compliance System</p>
        </div>

        <div className="bg-surface/80 backdrop-blur-xl border border-border rounded-3xl p-8 shadow-2xl transition-all duration-300">
          <div className="flex justify-center space-x-4 mb-6">
            <button 
              onClick={() => setIsLoginMode(true)} 
              className={`pb-2 text-sm font-bold transition-colors border-b-2 ${isLoginMode ? 'text-primary border-primary' : 'text-muted-foreground border-transparent hover:text-foreground'}`}
            >
              Sign In
            </button>
            <button 
              onClick={() => setIsLoginMode(false)} 
              className={`pb-2 text-sm font-bold transition-colors border-b-2 ${!isLoginMode ? 'text-primary border-primary' : 'text-muted-foreground border-transparent hover:text-foreground'}`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLoginMode && (
              <div className="space-y-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
                <Label htmlFor="username" className="text-foreground">Full Name</Label>
                <div className="relative group">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input 
                    id="username" 
                    type="text" 
                    placeholder="Enter your full name" 
                    value={username} 
                    onChange={e => setUsername(e.target.value)} 
                    required={!isLoginMode}
                    className="bg-background/50 border-border pl-10 h-12 text-foreground focus:ring-primary focus:border-primary placeholder:text-muted-foreground"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <Label htmlFor="email" className="text-foreground">Work Email</Label>
              <div className="relative group">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="name@company.com" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                  required 
                  className="bg-background/50 border-border pl-10 h-12 text-foreground focus:ring-primary focus:border-primary placeholder:text-muted-foreground"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <Label htmlFor="password" className="text-foreground">Password</Label>
              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input 
                  id="password" 
                  type="password" 
                  placeholder="••••••••••••" 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  required 
                  className="bg-background/50 border-border pl-10 h-12 text-foreground focus:ring-primary focus:border-primary placeholder:text-muted-foreground"
                />
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold tracking-wide rounded-xl shadow-lg shadow-primary/20 transition-all">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <span className="flex items-center gap-2">{isLoginMode ? 'Sign In' : 'Create Account'} <ArrowRight className="w-4 h-4" /></span>}
            </Button>
            
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-surface/80 px-2 text-muted-foreground font-medium rounded-md">Or continue without account</span>
              </div>
            </div>

            <Button 
              type="button" 
              variant="outline" 
              onClick={() => {
                login({ id: 'guest', username: 'Guest User', email: 'guest@aegiscompliance.com', role: 'guest', isGuest: true });
                toastSuccess('Guest Session', 'You are browsing as a guest.');
                router.push('/');
              }}
              className="w-full h-12 bg-muted/50 border-border hover:bg-muted text-foreground text-sm font-bold tracking-wide rounded-xl transition-all"
            >
              Continue as Guest
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
