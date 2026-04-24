"use client"

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ArrowLeft, ArrowRight, Loader2, CheckCircle2, XCircle, ShieldCheck, ShieldAlert, AlertTriangle, Check, Cpu, BarChart3, UtensilsCrossed, Landmark, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useToast } from "@/components/ui/toast"

const STEPS = ['Basic Info', 'Category Questions', 'Compliance Attributes', 'Review & Submit']

const CATEGORY_ICONS: Record<string, any> = { SaaS: Cpu, Data: BarChart3, Food: UtensilsCrossed, Fintech: Landmark }

const CATEGORIES = [
  { id: 'SaaS', label: 'SaaS / AI Product', desc: 'Cloud software, AI tools, automation platforms' },
  { id: 'Data', label: 'Data / Tracking App', desc: 'Analytics, tracking, data collection services' },
  { id: 'Food', label: 'Food Product', desc: 'Consumables, packaged food, beverages' },
  { id: 'Fintech', label: 'Fintech Product', desc: 'Payments, banking, financial services' },
]

interface Question { id: string; label: string; conditionalOn?: string }

const CATEGORY_QUESTIONS: Record<string, Question[]> = {
  SaaS: [
    { id: 'usesAiDecisionMaking', label: 'Does your system make automated decisions?' },
    { id: 'tracksUserBehavior', label: 'Does it profile users or track behavior?' },
    { id: 'automatedDecisionMaking', label: 'Is AI used for critical decisions (not just recommendations)?' },
    { id: 'storesPersonalData', label: 'Does it store personal user data?' },
    { id: 'hasUserConsent', label: 'Do you collect explicit user consent?', conditionalOn: 'storesPersonalData' },
    { id: 'hasPrivacyPolicy', label: 'Is a privacy policy published and accessible?', conditionalOn: 'storesPersonalData' },
    { id: 'sharedWithThirdParties', label: 'Is data shared with third-party services?' },
  ],
  Data: [
    { id: 'storesPersonalData', label: 'Do you collect personal data?' },
    { id: 'tracksUserBehavior', label: 'Do you track user behavior or browsing patterns?' },
    { id: 'collectsLocation', label: 'Do you collect location data?' },
    { id: 'sharedWithThirdParties', label: 'Do you share data with third parties?' },
    { id: 'hasUserConsent', label: 'Do you collect explicit consent before data collection?', conditionalOn: 'storesPersonalData' },
    { id: 'hasPrivacyPolicy', label: 'Do you allow users to request data deletion?', conditionalOn: 'storesPersonalData' },
    { id: 'usesBiometrics', label: 'Do you use biometric identifiers (face, fingerprint)?' },
  ],
  Food: [
    { id: 'hasExpiryDate', label: 'Does the product have an expiry date?' },
    { id: 'hasReturnPolicy', label: 'Are ingredients clearly listed on packaging?' },
    { id: 'hasPrivacyPolicy', label: 'Is FSSAI / FDA certification available?' },
  ],
  Fintech: [
    { id: 'storesPersonalData', label: 'Does it process or store financial data?' },
    { id: 'automatedDecisionMaking', label: 'Does it make automated credit/risk decisions?' },
    { id: 'hasUserConsent', label: 'Is explicit consent obtained for financial processing?', conditionalOn: 'storesPersonalData' },
    { id: 'usesBiometrics', label: 'Does it use biometric authentication?' },
    { id: 'sharedWithThirdParties', label: 'Is financial data shared with third parties?' },
    { id: 'collectsLocation', label: 'Does it collect transaction location data?' },
    { id: 'hasPrivacyPolicy', label: 'Is RBI / regulatory compliance documentation available?' },
  ],
}

export default function CreateProductPage() {
  const router = useRouter()
  const { success: toastSuccess, error: toastError } = useToast()

  const [step, setStep] = useState(0)
  const [regions, setRegions] = useState<any[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitResult, setSubmitResult] = useState<any>(null)
  const [errorMsg, setErrorMsg] = useState('')

  // Step 1: Basic Info
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [price, setPrice] = useState('99.99')
  const [regionId, setRegionId] = useState('')

  // Step 2 & 3: Dynamic answers
  const [answers, setAnswers] = useState<Record<string, boolean>>({})

  useEffect(() => {
    fetch('/api/regions').then(r => r.json()).then(d => {
      if (d.success) {
        setRegions(d.data)
        if (d.data.length > 0) setRegionId(d.data[0].region_id.toString())
      }
    }).catch(console.error)
  }, [])

  const toggleAnswer = (id: string) => setAnswers(prev => ({ ...prev, [id]: !prev[id] }))

  const visibleQuestions = (CATEGORY_QUESTIONS[category] || []).filter(q => {
    if (!q.conditionalOn) return true
    return answers[q.conditionalOn] === true
  })

  const canProceed = () => {
    if (step === 0) return name.trim() !== '' && category !== '' && price !== ''
    return true
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    setErrorMsg('')
    try {
      const res = await fetch('/api/product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: name, category, price: parseFloat(price) || 99.99,
          regionId: regionId ? parseInt(regionId) : undefined,
          hasExpiryDate: !!answers.hasExpiryDate,
          hasUserConsent: !!answers.hasUserConsent,
          storesPersonalData: !!answers.storesPersonalData,
          hasReturnPolicy: !!answers.hasReturnPolicy,
          usesAiDecisionMaking: !!answers.usesAiDecisionMaking,
          tracksUserBehavior: !!answers.tracksUserBehavior,
          sharedWithThirdParties: !!answers.sharedWithThirdParties,
          collectsLocation: !!answers.collectsLocation,
          hasPrivacyPolicy: !!answers.hasPrivacyPolicy,
          usesBiometrics: !!answers.usesBiometrics,
          automatedDecisionMaking: !!answers.automatedDecisionMaking,
        })
      })
      const data = await res.json()
      if (data.success) {
        setSubmitResult(data.data)
        toastSuccess('Product Created', `"${name}" compliance evaluated.`)
      } else {
        setErrorMsg(data.error || 'Failed to create product.')
        toastError('Creation Failed', data.error)
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Compliance risk preview for Step 4
  const getRiskPreview = () => {
    const risks: string[] = []
    if (answers.storesPersonalData && !answers.hasUserConsent) risks.push('GDPR Risk — Stores personal data without consent')
    if (answers.usesAiDecisionMaking && !answers.hasUserConsent) risks.push('EU AI Act Risk — AI decisions without user consent')
    if (answers.tracksUserBehavior && !answers.hasPrivacyPolicy) risks.push('CCPA Risk — Tracking without privacy policy')
    if (answers.usesBiometrics && !answers.hasPrivacyPolicy) risks.push('Biometrics Risk — Biometric data without policy')
    if (answers.sharedWithThirdParties && !answers.hasUserConsent) risks.push('Data Sharing Risk — Third-party sharing without consent')
    if (answers.automatedDecisionMaking && !answers.hasUserConsent) risks.push('Automated Decision Risk — No human oversight disclosed')
    return risks
  }

  const ToggleCard = ({ id, label, checked }: { id: string; label: string; checked: boolean }) => (
    <button
      type="button"
      onClick={() => toggleAnswer(id)}
      className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 group ${checked
        ? 'border-primary bg-primary/5 shadow-sm'
        : 'border-border bg-card hover:border-muted-foreground/30 hover:bg-muted/20'}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${checked ? 'bg-primary text-white' : 'bg-muted border border-border'}`}>
          {checked && <Check className="w-3.5 h-3.5" />}
        </div>
      </div>
    </button>
  )

  // If submitted successfully, show result
  if (submitResult) {
    const isCompliant = submitResult.status === 'COMPLIANT'
    return (
      <div className="container mx-auto max-w-3xl py-8 space-y-6">
        <div className="text-center space-y-4">
          <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center ${isCompliant ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
            {isCompliant ? <ShieldCheck className="w-10 h-10 text-emerald-500" /> : <ShieldAlert className="w-10 h-10 text-red-500" />}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Product Created</h1>
          <p className="text-muted-foreground">"{name}" has been registered and evaluated by the compliance engine.</p>
        </div>

        <Card className="bg-card border-border shadow-sm overflow-hidden">
          <CardHeader className={`border-b py-4 ${isCompliant ? 'bg-emerald-500/5' : 'bg-red-500/5'}`}>
            <CardTitle className="flex items-center gap-2 text-base">
              Overall Status:
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${isCompliant ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-red-500/10 text-red-600 border border-red-500/20'}`}>
                {submitResult.status}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            {submitResult.compliance_checks?.map((c: any, i: number) => (
              <div key={i} className={`p-4 rounded-lg border ${c.compliance_status === 'NON_COMPLIANT' ? 'border-red-500/20 bg-red-500/5' : 'border-emerald-500/20 bg-emerald-500/5'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm">{c.law_name} — {c.article}</span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${c.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-600' : 'bg-amber-500/10 text-amber-600'}`}>{c.severity}</span>
                </div>
                <p className="text-sm text-muted-foreground">{c.judge_verdict}</p>
                {c.engineering_fix && (
                  <p className="mt-2 text-xs font-mono text-emerald-600 bg-emerald-500/5 p-2 rounded border border-emerald-500/20">Fix: {c.engineering_fix}</p>
                )}
              </div>
            ))}
            {(!submitResult.compliance_checks || submitResult.compliance_checks.length === 0) && (
              <div className="text-center py-6 text-emerald-600 font-semibold flex items-center justify-center gap-2">
                <ShieldCheck className="w-5 h-5" /> No violations detected. Product is fully compliant.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-3 justify-center">
          <Link href="/products"><Button variant="outline" className="shadow-sm"><ArrowLeft className="w-4 h-4 mr-2" /> Back to Catalog</Button></Link>
          <Button onClick={() => { setSubmitResult(null); setStep(0); setName(''); setCategory(''); setPrice('99.99'); setAnswers({}) }} className="shadow-sm">
            <Package className="w-4 h-4 mr-2" /> Create Another
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto max-w-4xl space-y-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Package className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Register New Product</h1>
            <p className="text-sm text-muted-foreground">Multi-step compliance-aware product registration</p>
          </div>
        </div>
        <Link href="/products"><Button variant="outline" className="shadow-sm"><ArrowLeft className="w-4 h-4 mr-2" /> Cancel</Button></Link>
      </div>

      {/* PROGRESS BAR */}
      <div className="relative">
        <div className="flex items-center justify-between">
          {STEPS.map((s, i) => (
            <div key={i} className="flex flex-col items-center z-10 flex-1">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all duration-300 ${
                i < step ? 'bg-primary border-primary text-white' :
                i === step ? 'bg-primary/10 border-primary text-primary' :
                'bg-muted border-border text-muted-foreground'
              }`}>
                {i < step ? <Check className="w-5 h-5" /> : i + 1}
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-wider mt-2 text-center ${i <= step ? 'text-primary' : 'text-muted-foreground'}`}>{s}</span>
            </div>
          ))}
        </div>
        <div className="absolute top-5 left-[12.5%] right-[12.5%] h-0.5 bg-border -z-0">
          <div className="h-full bg-primary transition-all duration-500" style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }} />
        </div>
      </div>

      {/* STEP CONTENT */}
      <Card className="bg-card border-border shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-5">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Step {step + 1}: {STEPS[step]}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {/* STEP 0: Basic Info */}
          {step === 0 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Product Name *</Label>
                  <Input placeholder="e.g. HireSense AI" value={name} onChange={e => setName(e.target.value)} required className="h-11 shadow-sm" />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Price ($) *</Label>
                  <Input type="number" min="0" step="0.01" value={price} onChange={e => setPrice(e.target.value)} required className="h-11 shadow-sm" />
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Target Region</Label>
                <select value={regionId} onChange={e => setRegionId(e.target.value)} className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:ring-1 focus:ring-primary">
                  {regions.map(r => <option key={r.region_id} value={r.region_id}>{r.region_name}</option>)}
                </select>
              </div>
              <div className="space-y-3">
                <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Product Category *</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CATEGORIES.map(c => (
                    <button
                      key={c.id} type="button"
                      onClick={() => { setCategory(c.id); setAnswers({}) }}
                      className={`text-left p-4 rounded-xl border-2 transition-all duration-200 ${category === c.id ? 'border-primary bg-primary/5 shadow-md' : 'border-border hover:border-muted-foreground/30 hover:bg-muted/20'}`}
                    >
                      <div className="flex items-center gap-3">
                        {React.createElement(CATEGORY_ICONS[c.id] || Package, { className: 'w-6 h-6 text-primary shrink-0' })}
                        <div>
                          <div className="font-bold text-sm">{c.label}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{c.desc}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 1: Category-Specific Questions */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground mb-2">Answer the following questions specific to <strong>{CATEGORIES.find(c => c.id === category)?.label}</strong> products. These determine which regulations apply.</p>
              {visibleQuestions.length > 0 ? (
                <div className="space-y-3">
                  {visibleQuestions.map(q => (
                    <ToggleCard key={q.id} id={q.id} label={q.label} checked={!!answers[q.id]} />
                  ))}
                </div>
              ) : (
                <p className="text-center py-8 text-muted-foreground">No additional questions for this category.</p>
              )}
            </div>
          )}

          {/* STEP 2: Additional Compliance Attributes */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground mb-2">Confirm any remaining compliance-relevant attributes not covered by category questions.</p>
              {[
                { id: 'hasExpiryDate', label: 'Product has an expiry date' },
                { id: 'hasReturnPolicy', label: 'Return/refund policy exists' },
                { id: 'hasUserConsent', label: 'Explicit user consent is collected' },
                { id: 'storesPersonalData', label: 'Stores personal data' },
                { id: 'tracksUserBehavior', label: 'Tracks user behavior' },
                { id: 'usesAiDecisionMaking', label: 'Uses AI for decision making' },
                { id: 'sharedWithThirdParties', label: 'Data shared with third parties' },
                { id: 'collectsLocation', label: 'Collects location data' },
                { id: 'hasPrivacyPolicy', label: 'Privacy policy available' },
                { id: 'usesBiometrics', label: 'Uses biometric data' },
                { id: 'automatedDecisionMaking', label: 'Automated decision-making (no human review)' },
              ].filter(attr => !(CATEGORY_QUESTIONS[category] || []).some(q => q.id === attr.id)).map(attr => (
                <ToggleCard key={attr.id} id={attr.id} label={attr.label} checked={!!answers[attr.id]} />
              ))}
              {(CATEGORY_QUESTIONS[category] || []).length >= 11 && (
                <p className="text-center py-4 text-emerald-600 font-semibold text-sm flex items-center justify-center gap-1.5"><Check className="w-4 h-4" /> All attributes covered by category questions</p>
              )}
            </div>
          )}

          {/* STEP 3: Review & Submit */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground border-b pb-2">Product Details</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span className="font-bold">{name}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Category</span><span className="font-bold">{CATEGORIES.find(c => c.id === category)?.label}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Price</span><span className="font-bold">${parseFloat(price).toFixed(2)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Region</span><span className="font-bold">{regions.find(r => r.region_id.toString() === regionId)?.region_name || 'Global'}</span></div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground border-b pb-2">Compliance Inputs</h3>
                  <div className="space-y-1.5 text-sm max-h-48 overflow-y-auto">
                    {Object.entries(answers).filter(([, v]) => v).map(([k]) => (
                      <div key={k} className="flex items-center gap-2 text-emerald-600">
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-xs">{k.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}</span>
                      </div>
                    ))}
                    {Object.entries(answers).filter(([, v]) => !v).length > 0 && Object.entries(answers).filter(([, v]) => v).length === 0 && (
                      <p className="text-xs text-muted-foreground italic">No attributes enabled</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Risk Preview */}
              {getRiskPreview().length > 0 && (
                <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-amber-600 font-bold text-sm">
                    <AlertTriangle className="w-4 h-4" /> Compliance Risk Preview
                  </div>
                  <div className="space-y-1">
                    {getRiskPreview().map((r, i) => <p key={i} className="text-sm text-amber-700">{r}</p>)}
                  </div>
                  <p className="text-[10px] text-muted-foreground italic mt-2">These are preliminary checks. Full evaluation happens after submission.</p>
                </div>
              )}
              {getRiskPreview().length === 0 && (
                <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  <div>
                    <p className="font-bold text-sm text-emerald-700">No obvious compliance risks detected</p>
                    <p className="text-xs text-muted-foreground">Full regulatory evaluation will run after submission.</p>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-red-700 text-sm">
                  <XCircle className="w-4 h-4 mt-0.5 shrink-0" /><p className="font-medium">{errorMsg}</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* NAVIGATION BUTTONS */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => setStep(s => s - 1)} disabled={step === 0} className="shadow-sm">
          <ArrowLeft className="w-4 h-4 mr-2" /> Previous
        </Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={() => setStep(s => s + 1)} disabled={!canProceed()} className="shadow-sm">
            Next <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={isSubmitting || !canProceed()} className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm min-w-[200px]">
            {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Evaluating...</> : <><CheckCircle2 className="w-4 h-4 mr-2" /> Submit & Evaluate</>}
          </Button>
        )}
      </div>
    </div>
  )
}
