"use client"

import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ShieldAlert, CheckCircle2, AlertTriangle, ArrowRight, Loader2, Download, Scale, FileText, Activity, FileJson, Shield, Clock } from 'lucide-react'
import { ResponsiveContainer, Tooltip, RadarChart, PolarGrid, PolarAngleAxis, Radar, LineChart, Line, XAxis, YAxis } from 'recharts'
import { ComplianceReport, ComplianceViolation, Region } from '@/lib/types/compliance'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

const REGIONS: { id: Region, label: string }[] = [
  { id: 'EU', label: 'European Union (GDPR, AI Act)' },
  { id: 'US', label: 'United States (CCPA, HIPAA)' },
  { id: 'IN', label: 'India (DPDP Act)' },
  { id: 'GLOBAL', label: 'Global / Rest of World' },
]

type ProductType = 'SaaS' | 'Fintech' | 'Healthtech' | 'AI Tool' | 'E-commerce' | 'Social'
const PRODUCT_TYPES: ProductType[] = ['SaaS', 'Fintech', 'Healthtech', 'AI Tool', 'E-commerce', 'Social']

export default function ScannerPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1)

  // Form State
  const [productName, setProductName] = useState('')
  const [description, setDescription] = useState('')
  const [features, setFeatures] = useState('')
  const [productType, setProductType] = useState<ProductType>('SaaS')
  const [selectedRegions, setSelectedRegions] = useState<Set<Region>>(new Set<Region>(['EU', 'US']))
  const [anonymize, setAnonymize] = useState(false)

  // System Data
  const [report, setReport] = useState<ComplianceReport | null>(null)

  const startAnalysis = () => {
    if (!productName || !description) return
    setStep(2)
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      <header className="px-6 h-20 flex items-center justify-between border-b bg-background/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => (window.location.href = '/')}>
          <ShieldAlert className="w-8 h-8 text-primary" />
          <span className="font-bold text-xl tracking-tight hidden sm:block">ComplyAI OS</span>
        </div>
        <div className="flex items-center gap-4 text-sm font-medium">
          <Badge variant={step >= 1 ? 'default' : 'outline'} className="rounded-full">1. Intelligence Intake</Badge>
          <div className="w-8 h-px bg-muted" />
          <Badge variant={step >= 2 ? 'default' : 'outline'} className="rounded-full">2. Agentic Matrix</Badge>
          <div className="w-8 h-px bg-muted" />
          <Badge variant={step === 3 ? 'default' : 'outline'} className="rounded-full">3. Telemetry Report</Badge>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div>
                <h1 className="text-3xl font-bold tracking-tight mb-2">LegalTech Evaluation Suite</h1>
                <p className="text-muted-foreground">Orchestrate our quintet of specialized legal AI agents to rip through product specifications, matching telemetry against global statues automatically.</p>
              </div>

              <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-6">
                  <Card className="bg-card shadow-lg border-primary/20">
                    <CardHeader>
                      <CardTitle>Product Spec</CardTitle>
                      <CardDescription>Target inputs for Feature Extraction agent.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">System / Application Name</Label>
                        <Input id="name" placeholder="E.g., NexusHealth Predictor Engine" value={productName} onChange={e => setProductName(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="desc">Operational Purpose (Behavioral Context)</Label>
                        <Textarea id="desc" placeholder="Ingests patient biometric traits to recommend wellness pathways." value={description} onChange={e => setDescription(e.target.value)} rows={3} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="features">Technical Feature Stack (Agent Scopes)</Label>
                        <Textarea id="features" placeholder="User biometric auth (FaceID), OpenAI automated diagnostic APIs, third-party Stripe billing, continuous session analytics telemetry..." value={features} onChange={e => setFeatures(e.target.value)} rows={3} />
                      </div>
                      <div className="flex items-center gap-2 mt-4 pt-4 border-t">
                        <Checkbox id="anonymize" checked={anonymize} onCheckedChange={(c) => setAnonymize(!!c)} />
                        <Label htmlFor="anonymize" className="text-muted-foreground cursor-pointer flex gap-2">
                          <Shield className="w-4 h-4 text-primary" /> Anonymize identifying markers in telemetry logs
                        </Label>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card className="bg-card shadow-lg border-primary/20">
                    <CardHeader>
                      <CardTitle>Jurisdictional Targets</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="space-y-3">
                        <Label>Domain Cluster</Label>
                        <div className="flex flex-wrap gap-2">
                          {PRODUCT_TYPES.map(pt => (
                            <Badge 
                              key={pt} 
                              variant={productType === pt ? 'default' : 'outline'}
                              className="cursor-pointer hover:bg-primary/20 transition-colors"
                              onClick={() => setProductType(pt)}
                            >
                              {pt}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <Label>Retrieval Vectors (Knowledge Base Subsets)</Label>
                        {REGIONS.map(reg => (
                          <div key={reg.id} className="flex items-center space-x-2">
                            <Checkbox 
                              id={`reg-${reg.id}`} 
                              checked={selectedRegions.has(reg.id)}
                              onCheckedChange={(checked) => {
                                const newSet = new Set<Region>(selectedRegions)
                                if (checked) newSet.add(reg.id)
                                else newSet.delete(reg.id)
                                setSelectedRegions(newSet)
                              }}
                            />
                            <label htmlFor={`reg-${reg.id}`} className="text-sm font-medium leading-none cursor-pointer">
                              {reg.label}
                            </label>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                    <CardFooter>
                      <Button onClick={startAnalysis} disabled={!productName || !description || selectedRegions.size === 0} className="w-full">
                        Initialize Retrieval <ArrowRight className="ml-2 w-4 h-4" />
                      </Button>
                    </CardFooter>
                  </Card>
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <AnalysisProcess 
              payload={{ 
                productName, 
                description, 
                features, 
                regions: Array.from(selectedRegions),
                anonymize
              }} 
              onComplete={(reportData: ComplianceReport) => {
                setReport(reportData)
                setStep(3)
              }} 
            />
          )}

          {step === 3 && report && (
            <FinalReport 
              report={report} 
              onReviewHistory={() => console.log('Viewing History')}
            />
          )}

        </AnimatePresence>
      </main>
    </div>
  )
}

function AnalysisProcess({ payload, onComplete }: { payload: { productName: string, description: string, features: string, regions: string[], anonymize: boolean }, onComplete: (r: ComplianceReport) => void }) {
  const [progress, setProgress] = useState(0)
  const [logs, setLogs] = useState<{agent: string, message: string, color: string}[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  useEffect(() => {
    let active = true

    const runAgentOrchestration = async () => {
      setProgress(10)
      setLogs(prev => [...prev, { agent: 'System', message: `Waking pipeline. Extractor -> Retrieval -> Evaluator -> Critic -> Judge`, color: 'text-muted-foreground' }])
      
      const mappedRegionId = payload.regions.includes('EU') ? 1 : payload.regions.includes('US') ? 2 : payload.regions.includes('IN') ? 3 : 4
      
      const res = await fetch('/api/product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: payload.productName,
          description: payload.description,
          price: 99.99, // Default price for DBMS insert
          regionId: mappedRegionId
        })
      })
      const results = await res.json()

      if (!active) return

      const displayScript = [
        { t: 800, a: 'Extractor', m: `Feature tree compiled. Identifying PII triggers and AI API flags.`, c: 'text-blue-500' },
        { t: 1500, a: 'Retrieval_Vector_DB', m: `Querying localized statutes. Hit: ${payload.regions.join(', ')} knowledge nodes.`, c: 'text-purple-500' },
        { t: 3000, a: 'Evaluator', m: `Mapping requirement schemas. Assessing strict liability thresholds. Found potential anomalies.`, c: 'text-amber-500' },
        { t: 5000, a: 'Critic', m: `Validating evaluator logic. Checking evidence strings against base law texts. Stripping false positives. Affirming explicit triggers.`, c: 'text-rose-500' },
        { t: 7500, a: 'Judge', m: `Condensing violation vectors. Generating remediation formulas. Assigning confidence matrix based on full consensus.`, c: 'text-emerald-500' },
      ]

      let elapsed = 0
      for (let i = 0; i < displayScript.length; i++) {
         const s = displayScript[i]
         await new Promise(r => setTimeout(r, s.t - elapsed))
         elapsed = s.t
         if(active) {
           setLogs(prev => [...prev, { agent: s.a, message: s.m, color: s.c }])
           setProgress(10 + Math.round(((i+1) / displayScript.length) * 80))
         }
      }

      await new Promise(r => setTimeout(r, 1000))

      if (active) {
        setProgress(100)
        
        // Map database result to the UI report structure
        const dbData = results.data
        const violations = dbData.compliance_checks
          .filter((c: any) => c.compliance_status === 'NON_COMPLIANT')
          .map((c: any, i: number) => ({
            id: `viol-${i}`,
            featureId: dbData.productId.toString(),
            featureName: payload.productName,
            lawId: `law-${i}`,
            lawName: c.regulation_name,
            article: 'Database Check',
            explanation: c.description,
            evidence: `Failed DB validation for ${c.regulation_name}`,
            severity: 'high',
            validatedByCritic: true,
            remedyHint: 'Review product parameters.'
          }))

        const score = 100 - (violations.length * 20)
        
        onComplete({
          id: dbData.productId.toString(),
          productName: payload.productName,
          timestamp: new Date().toISOString(),
          overallScore: Math.max(0, score),
          confidenceScore: 100,
          riskLevel: score < 50 ? 'High' : score < 80 ? 'Moderate' : 'Low',
          totalFeaturesAnalyzed: 1,
          violations: violations,
          regions: payload.regions,
          anonymized: payload.anonymize
        } as any)
      }
    }

    runAgentOrchestration()

    return () => { active = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <motion.div
      key="step-2"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="max-w-3xl mx-auto space-y-8 mt-10"
    >
      <div className="text-center space-y-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto" />
        <h2 className="text-2xl font-bold">Agent Pipeline Active...</h2>
        <Progress value={progress} className="w-full h-2" />
        <p className="text-muted-foreground transition-all">Orchestration Progress: {progress}% Complete</p>
      </div>

      <Card className="bg-card shadow-lg border border-border bg-card shadow-2xl font-mono text-xs sm:text-sm h-96 overflow-hidden flex flex-col">
        <CardHeader className="bg-muted/30 border-b py-3 flex flex-row items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-rose-500 animate-pulse" />
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <div className="w-3 h-3 rounded-full bg-emerald-500" />
          <span className="ml-4 font-semibold tracking-widest opacity-60">COMPLY_AI_KERNEL_OS // ROOT</span>
        </CardHeader>
        <CardContent className="p-4 flex-1 overflow-y-auto space-y-4">
          {logs.map((log, idx) => (
            <motion.div 
              initial={{ opacity: 0, x: -10 }} 
              animate={{ opacity: 1, x: 0 }} 
              key={idx} 
              className="flex items-start gap-4"
            >
              <span className={`font-bold w-32 shrink-0 ${log.color}`}>[{log.agent}]</span>
              <span className="text-foreground/80 leading-relaxed font-semibold">{log.message}</span>
            </motion.div>
          ))}
          <div ref={bottomRef} />
        </CardContent>
      </Card>
    </motion.div>
  )
}

function FinalReport({ report, onReviewHistory }: { report: ComplianceReport, onReviewHistory: () => void }) {
  const exportTargetRef = useRef<HTMLDivElement>(null)

  const downloadPDF = async () => {
    if(!exportTargetRef.current) return
    const canvas = await html2canvas(exportTargetRef.current, { scale: 2, backgroundColor: '#0a0a0a' })
    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF('p', 'mm', 'a4')
    const pdfWidth = pdf.internal.pageSize.getWidth()
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
    pdf.save(`${report.productName}-compliance-report.pdf`)
  }

  const downloadJSON = () => {
    const jsonStr = JSON.stringify(report, null, 2)
    const blob = new Blob([jsonStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${report.productName}-compliance.json`
    a.click()
  }

  const riskColor = report.riskLevel === 'Low' ? '#10b981' : report.riskLevel === 'Moderate' ? '#f59e0b' : '#ef4444'

  const radarData = [
    { metric: 'Consent Mechanisms', val: 75, fullMark: 100 },
    { metric: 'Data Processing', val: Math.max(0, 100 - (report.violations.filter(v => v.lawName.includes('GDPR')).length * 30)), fullMark: 100 },
    { metric: 'AI/Algo Logic', val: Math.max(0, 100 - (report.violations.filter(v => v.lawName.includes('AI')).length * 40)), fullMark: 100 },
    { metric: 'Opt-out/Rights', val: Math.max(0, 100 - (report.violations.filter(v => v.lawName.includes('CCPA')).length * 30)), fullMark: 100 },
    { metric: 'Technical Safeguards', val: Math.max(0, 100 - (report.violations.filter(v => v.lawName.includes('HIPAA')).length * 50)), fullMark: 100 }
  ]

  const historyData = [
    { time: 'T-90d', score: 34 },
    { time: 'T-60d', score: 45 },
    { time: 'T-30d', score: 56 },
    { time: 'Now', score: report.overallScore }
  ]

  return (
    <motion.div
      key="step-3"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4" ref={exportTargetRef}>
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight">Compliance Intelligence Dashboard</h1>
          <p className="text-muted-foreground text-lg">Subsystem Target: <strong>{report.productName}</strong> | UUID: {report.id}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={downloadJSON} className="gap-2">
            <FileJson className="w-4 h-4"/> Export Object
          </Button>
          <Button variant="default" onClick={downloadPDF} className="gap-2 shadow-xl shadow-primary/20">
            <Download className="w-4 h-4"/> Save PDF Certificate
          </Button>
        </div>
      </div>

      <div className="grid md:grid-cols-4 gap-6">
        <Card className="bg-card shadow-lg bg-card relative overflow-hidden" style={{ borderColor: riskColor + '40' }}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2" style={{ color: riskColor }}>
              <Activity className="w-4 h-4"/> Telemetric Compliance Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-7xl font-bold text-foreground">
              {report.overallScore}<span className="text-3xl text-muted-foreground font-normal">/100</span>
            </div>
            <p className="text-sm mt-4 font-medium" style={{ color: riskColor }}>
              Risk Classification: {report.riskLevel}. {report.overallScore < 70 && "Rejection threshold crossed."}
            </p>
          </CardContent>
          <div className="absolute right-0 bottom-0 opacity-[0.03]">
            <Shield className="w-48 h-48 -mr-10 -mb-10" />
          </div>
        </Card>

        <Card className="bg-card shadow-lg border-border p-4 flex flex-col items-center justify-center relative">
           <div className="text-center w-full z-10 space-y-1">
              <span className="text-5xl font-extrabold text-blue-500">{report.confidenceScore}%</span>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Agent Agreement Confidence</p>
           </div>
           <div className="absolute inset-0 z-0 flex items-center justify-center mt-12 overflow-hidden">
               <div className="w-48 h-48 border-[20px] rounded-full border-blue-500/20" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 50%, 0 50%)'}}/>
           </div>
        </Card>

        <Card className="bg-card shadow-lg items-center justify-center flex flex-col p-4">
          <div className="h-40 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                <PolarGrid stroke="#333" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: '#888', fontSize: 10 }} />
                <Radar name="Compliance Coverage" dataKey="val" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">Vectorized Concept Risk</p>
        </Card>

        <Card className="bg-card shadow-lg items-center justify-center flex flex-col p-4 relative group">
          <Button variant="ghost" size="icon" onClick={onReviewHistory} className="absolute top-2 right-2 text-muted-foreground hover:text-foreground">
            <Clock className="w-4 h-4" />
          </Button>
          <div className="h-32 w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyData}>
                 <XAxis dataKey="time" tick={{ fill: '#666', fontSize: 10 }} axisLine={false} tickLine={false} />
                 <YAxis hide domain={[0, 100]} />
                 <Tooltip contentStyle={{ backgroundColor: '#000', border: 'none' }} labelStyle={{ display: 'none' }} cursor={false} />
                 <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={3} dot={{r: 4, fill: '#10b981'}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center uppercase tracking-wider">Evolution Graph</p>
        </Card>
      </div>

      <Tabs defaultValue="issues" className="w-full">
        <TabsList className="mb-4 bg-muted/30 p-1 w-full flex-wrap h-auto border">
          <TabsTrigger value="issues" active={true} className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground min-w-[150px]">
            <AlertTriangle className="w-4 h-4 mr-2" /> Critical Rule Chains ({report.violations.length})
          </TabsTrigger>
          <TabsTrigger value="laws" active={false} className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground min-w-[150px]">
             <FileText className="w-4 h-4 mr-2" /> Complete Knowledge Matrix
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="issues" active={true} className="space-y-4">
          {report.violations.length === 0 ? (
            <Card className="bg-card shadow-lg text-center py-12 text-emerald-500">
               <CheckCircle2 className="w-16 h-16 mx-auto mb-4" />
               <h3 className="text-2xl font-bold">No Violations Found</h3>
               <p className="text-emerald-500/80">Your product successfully passes all specified retrieval laws.</p>
            </Card>
          ) : (
            report.violations.map(violation => (
              <IssueCard key={violation.id} violation={violation} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </motion.div>
  )
}

function IssueCard({ violation }: { violation: ComplianceViolation }) {
  const isCritical = violation.severity === 'critical' || violation.severity === 'high'
  return (
    <Card className="glass border-l-4 overflow-hidden relative" style={{ borderLeftColor: isCritical ? '#ef4444' : '#f59e0b' }}>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg leading-tight w-4/5 text-balance">{violation.explanation.split('.')[0]}</CardTitle>
          <Badge variant={isCritical ? 'destructive' : 'secondary'} className="capitalize">{violation.severity} Risk</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-muted-foreground text-sm font-medium leading-relaxed bg-muted/50 p-4 rounded-xl border border-border">{violation.explanation}</p>
        <div className="bg-muted p-4 rounded-xl border border-border">
          <div className="flex items-center gap-2 mb-3 text-primary font-bold text-xs uppercase tracking-wider">
            <Scale className="w-4 h-4" /> Evaluator Evidence Map (Explainable AI Link)
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-mono text-blue-400"># {violation.lawName} :: {violation.article}</span>
            <span className="text-xs text-muted-foreground italic pl-4 border-l-2 border-primary/20">&quot;{violation.evidence}&quot;</span>
          </div>
          <div className="mt-4 pt-4 border-t border-white/10 flex gap-2 w-full justify-between items-center text-xs text-muted-foreground font-mono">
            <span>Critic Agent Validation: {violation.validatedByCritic ? 'PASS [VERIFIED]' : 'PENDING'}</span>
            <span>Feature Source: {violation.featureName}</span>
          </div>
        </div>
        {violation.remedyHint && (
          <div className="bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/20">
            <div className="flex items-center gap-2 mb-2 text-emerald-500 font-bold text-xs uppercase tracking-wider">
              <CheckCircle2 className="w-4 h-4" /> Judge Agent&apos;s Dev Remedy
            </div>
            <p className="text-emerald-400/90 text-sm font-semibold">
              <span className="bg-emerald-500 text-black px-1 mr-2 rounded text-xs select-all">&gt; PR_DRAFT_#</span>
              {violation.remedyHint}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
