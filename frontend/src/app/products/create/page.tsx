"use client"

import React, { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ArrowLeft, Loader2, Check, Cpu, UtensilsCrossed, Landmark, Activity, FileText, AlertTriangle, ShieldCheck, ShieldAlert, XCircle, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useToast } from "@/components/ui/toast"

const STEPS = ['Basic Info', 'Category Questions', 'Compliance Rules', 'Review & Submit']

const CATEGORY_ICONS: Record<string, any> = { SaaS: Cpu, Food: UtensilsCrossed, Healthcare: Activity, Fintech: Landmark }

const CATEGORIES = [
  { id: 'SaaS', label: 'Software / SaaS Product', desc: 'Cloud software, AI tools, automation platforms' },
  { id: 'Food', label: 'Food & Beverage Product', desc: 'Consumables, packaged food, beverages' },
  { id: 'Healthcare', label: 'Healthcare / Pharma Product', desc: 'Medical devices, pharma, health apps' },
  { id: 'Fintech', label: 'Financial / Fintech Product', desc: 'Payments, banking, financial services' },
]

// Phase 1: Supported Regions
const SUPPORTED_REGIONS = ['Europe', 'India', 'USA']

interface Question { id: string; label: string; conditionalOn?: string }

// PHASE 4: Category-based questions (Step 2)
const CATEGORY_QUESTIONS: Record<string, Question[]> = {
  SaaS: [
    { id: 'collectsPersonalData', label: 'Does your system collect personal data?' },
    { id: 'tracksUserBehavior', label: 'Does it track user behavior?' },
    { id: 'usesAiDecisionMaking', label: 'Does it use AI for decision-making?' },
    { id: 'performsUserProfiling', label: 'Does it perform user profiling?' },
    { id: 'sharedWithThirdParties', label: 'Is data shared with third parties?' },
    { id: 'storesDataLongTerm', label: 'Does it store user data long-term?' },
    { id: 'usesCookiesTracking', label: 'Does it use cookies or tracking tools?' },
    { id: 'identityLinkedToData', label: 'Is user identity linked to stored data?' },
  ],
  Food: [
    { id: 'hasExpiryDate', label: 'Does the product have an expiry date?' },
    { id: 'ingredientsListed', label: 'Are ingredients listed?' },
    { id: 'containsAlcohol', label: 'Does the product contain alcohol?' },
    { id: 'containsTobacco', label: 'Does the product contain tobacco or nicotine?' },
    { id: 'packagedOrRaw', label: 'Is it packaged or raw?' },
    { id: 'includesPreservatives', label: 'Does it include preservatives or additives?' },
    { id: 'manufacturedOrHandmade', label: 'Is it manufactured or handmade?' },
    { id: 'soldAcrossRegions', label: 'Is it sold across regions?' },
  ],
  Healthcare: [
    { id: 'regulatoryApprovalAvailable', label: 'Is regulatory approval available?' },
    { id: 'patientDataProtected', label: 'Is patient data protected?' },
    { id: 'dataEncrypted', label: 'Is data encrypted?' },
    { id: 'accessControlsImplemented', label: 'Are access controls implemented?' },
    { id: 'auditLogsMaintained', label: 'Are audit logs maintained?' },
    { id: 'isMedicalDevice', label: 'Is it a medical device?' },
    { id: 'storesMedicalRecords', label: 'Does it store medical records?' },
  ],
  Fintech: [
    { id: 'processesPayments', label: 'Does it process payments?' },
    { id: 'storesFinancialData', label: 'Does it store financial data?' },
    { id: 'linkedToBankAccounts', label: 'Is it linked to bank accounts?' },
    { id: 'supportsTransactions', label: 'Does it support transactions?' },
    { id: 'offersLendingInvestments', label: 'Does it offer lending/investments?' },
    { id: 'handlesCardPaymentInfo', label: 'Does it handle card/payment info?' },
    { id: 'isCrossBorder', label: 'Is it cross-border?' },
  ],
}

// PHASE 5: Region + Category specific compliance questions (Step 3)
const COMPLIANCE_QUESTIONS: Record<string, Record<string, Question[]>> = {
  Europe: {
    SaaS: [
      { id: 'hasUserConsent', label: 'Is explicit user consent collected? (GDPR)' },
      { id: 'requestDataDeletion', label: 'Can users request data deletion? (GDPR)' },
      { id: 'hasPrivacyPolicy', label: 'Is privacy policy available? (GDPR)' },
      { id: 'humanReviewAI', label: 'Is human review available for AI decisions? (AI Act)' },
      { id: 'usersInformedUsage', label: 'Are users informed about data usage? (GDPR)' },
    ],
    Food: [
      { id: 'allergensLabeled', label: 'Are allergens clearly labeled?' },
      { id: 'nutritionalValuesProvided', label: 'Are nutritional values provided?' },
      { id: 'ingredientTraceability', label: 'Is ingredient traceability maintained?' },
      { id: 'additivesApproved', label: 'Are additives EU-approved?' },
      { id: 'healthClaimsVerified', label: 'Are health claims verified?' },
      { id: 'packagingCompliant', label: 'Is packaging compliant with EU standards?' },
      { id: 'storageInstructionsProvided', label: 'Are storage instructions provided?' },
      { id: 'efsaCompliance', label: 'Is EFSA compliance ensured?' },
      { id: 'alcoholPercentageMentioned', label: 'Is alcohol percentage mentioned?', conditionalOn: 'containsAlcohol' },
      { id: 'ageRestrictionsApplied', label: 'Are age restrictions applied?', conditionalOn: 'containsAlcohol' },
    ],
    Healthcare: [
      { id: 'mdrCompliance', label: 'Is Medical Device Regulation (MDR) compliance ensured?' },
      { id: 'medicalDeviceCertified', label: 'Are medical device certifications available?' },
      { id: 'safetyClinicalValidation', label: 'Is safety and clinical validation completed?' },
      { id: 'hasUserConsent', label: 'Is explicit medical consent obtained under GDPR?' },
    ],
    Fintech: [
      { id: 'psd2Compliance', label: 'Is PSD2 compliance implemented?' },
      { id: 'strongCustomerAuthentication', label: 'Is Strong Customer Authentication (SCA) used?' },
      { id: 'transactionsEncrypted', label: 'Are transactions encrypted?' },
      { id: 'financialDataProtectedGDPR', label: 'Is financial data protected under GDPR?' },
      { id: 'fraudDetectionImplemented', label: 'Is fraud detection implemented?' },
      { id: 'auditLogsMaintained', label: 'Are audit logs maintained?' },
      { id: 'userConsentCollected', label: 'Is user consent collected?' },
      { id: 'secureApiAccess', label: 'Is secure API access used?' },
    ]
  },
  India: {
    SaaS: [
      { id: 'consentBeforeStoring', label: 'Is consent collected before storing data? (DPDP)' },
      { id: 'withdrawConsent', label: 'Can users withdraw consent? (DPDP)' },
      { id: 'purposeDefined', label: 'Is purpose clearly defined? (DPDP)' },
      { id: 'dataRetentionLimited', label: 'Is data retention limited? (DPDP)' },
      { id: 'grievanceSystem', label: 'Is grievance system available? (DPDP)' },
    ],
    Food: [
      { id: 'fssaiCertification', label: 'Is FSSAI certification available?' },
      { id: 'allergenDetails', label: 'Are allergen details provided?' },
      { id: 'storageInstructions', label: 'Are storage instructions mentioned?' },
      { id: 'manufacturingDate', label: 'Is manufacturing date available?' },
      { id: 'warningLabels', label: 'Are warning labels present?' },
    ],
    Healthcare: [
      { id: 'cdscoCompliance', label: 'Is CDSCO compliance followed?' },
      { id: 'medicalProductApproved', label: 'Is medical product approval obtained?' },
      { id: 'regulatoryCertification', label: 'Are regulatory certifications available?' },
      { id: 'hasPrivacyPolicy', label: 'Is a medical privacy policy published? (IT Act)' },
    ],
    Fintech: [
      { id: 'kycImplemented', label: 'Is KYC implemented? (RBI)' },
      { id: 'rbiCompliance', label: 'Is RBI compliance followed?' },
      { id: 'transactionsEncrypted', label: 'Are transactions encrypted?' },
      { id: 'fraudDetection', label: 'Is fraud detection present?' },
      { id: 'logsMaintained', label: 'Are logs maintained?' },
    ]
  },
  USA: {
    SaaS: [
      { id: 'optOutDataSelling', label: 'Can users opt out of data selling? (CCPA)' },
      { id: 'doNotSellOption', label: 'Is "Do Not Sell My Data" option available? (CCPA)' },
      { id: 'usersInformedUsage', label: 'Are users informed about data usage? (CCPA)' },
      { id: 'canDeleteData', label: 'Can users delete data? (CCPA)' },
      { id: 'privacyDisclosuresClear', label: 'Are privacy disclosures clear? (CCPA)' },
    ],
    Food: [
      { id: 'fdaRegistration', label: 'Is FDA registration available?' },
      { id: 'nutritionLabels', label: 'Are nutrition labels present?' },
      { id: 'ingredientDisclosures', label: 'Are ingredient disclosures complete?' },
      { id: 'warningsIncluded', label: 'Are warnings included?' },
      { id: 'packagingStandards', label: 'Are packaging standards followed?' },
    ],
    Healthcare: [
      { id: 'hipaaCompliance', label: 'Is HIPAA compliance implemented?' },
      { id: 'dataPrivacyProtection', label: 'Is data privacy protection for health records ensured?' },
      { id: 'secureStorageAccessControl', label: 'Are secure storage and access controls implemented?' },
      { id: 'hasPrivacyPolicy', label: 'Is HIPAA documentation available?' },
    ],
    Fintech: [
      { id: 'pciDssCompliance', label: 'Is PCI-DSS compliance followed?' },
      { id: 'transactionsEncrypted', label: 'Are transactions encrypted?' },
      { id: 'fraudDetectionEnabled', label: 'Is fraud detection enabled?' },
      { id: 'authenticationStrong', label: 'Is authentication strong?' },
      { id: 'logsMaintained', label: 'Are logs maintained?' },
    ]
  }
}

// Fallback
const FALLBACK_COMPLIANCE: Record<string, Question[]> = {
  SaaS: [{ id: 'hasUserConsent', label: 'Is explicit consent obtained?' }, { id: 'hasPrivacyPolicy', label: 'Is a privacy policy published?' }],
  Food: [{ id: 'hasReturnPolicy', label: 'Are ingredients listed?' }],
  Healthcare: [{ id: 'hasUserConsent', label: 'Is patient consent obtained?' }],
  Fintech: [{ id: 'hasUserConsent', label: 'Is consent obtained?' }]
}

// Fields that map to actual DB columns
const BASE_COLUMNS = [
  'hasExpiryDate', 'hasUserConsent', 'storesPersonalData', 'hasReturnPolicy',
  'usesAiDecisionMaking', 'tracksUserBehavior', 'sharedWithThirdParties',
  'collectsLocation', 'hasPrivacyPolicy', 'usesBiometrics', 'automatedDecisionMaking',
  'containsAlcohol', 'containsTobacco'
]

export default function CreateProductPage() {
  const router = useRouter()
  const { success: toastSuccess, error: toastError } = useToast()

  const [step, setStep] = useState(0)
  const [regions, setRegions] = useState<any[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitResult, setSubmitResult] = useState<any>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [coverageStatus, setCoverageStatus] = useState<any>(null)
  const [isCoverageLoading, setIsCoverageLoading] = useState(false)

  // Step 1: Basic Info
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [price, setPrice] = useState('99.99')
  const [regionId, setRegionId] = useState('')

  // Answers
  const [answers, setAnswers] = useState<Record<string, boolean>>({})

  useEffect(() => {
    fetch('/api/regions').then(r => r.json()).then(d => {
      if (d.success) {
        // Filter regions to only EU, India, USA
        const filtered = d.data.filter((r: any) => SUPPORTED_REGIONS.includes(r.region_name))
        setRegions(filtered)
        if (filtered.length > 0) setRegionId(filtered[0].region_id.toString())
      }
    }).catch(console.error)
  }, [])

  const selectedRegion = regions.find(r => r.region_id.toString() === regionId)
  const selectedRegionName = selectedRegion?.region_name || ''

  const toggleAnswer = (id: string) => setAnswers(prev => ({ ...prev, [id]: !prev[id] }))

  const getVisibleQuestions = (questions: Question[]) => {
    return questions.filter(q => {
      if (!q.conditionalOn) return true
      return answers[q.conditionalOn] === true
    })
  }

  const step1Questions = CATEGORY_QUESTIONS[category] || []
  
  let step2Questions: Question[] = []
  if (category) {
    const regionQuestions = COMPLIANCE_QUESTIONS[selectedRegionName]
    if (regionQuestions && regionQuestions[category]) {
      step2Questions = regionQuestions[category]
    } else {
      step2Questions = FALLBACK_COMPLIANCE[category] || []
    }
  }

  const visibleStep1Questions = getVisibleQuestions(step1Questions)
  const visibleStep2Questions = getVisibleQuestions(step2Questions)

  const canProceed = () => {
    if (step === 0) return name.trim() !== '' && category !== '' && price !== ''
    return true
  }

  const checkCoverage = async () => {
    if (!category || !regionId) return
    setIsCoverageLoading(true)
    try {
      const res = await fetch(`http://localhost:4000/api/compliance/coverage?category=${category}&regionId=${regionId}`)
      const d = await res.json()
      if (d.success) {
        setCoverageStatus(d)
        if (d.coverage === 'NO_COVERAGE') {
          setErrorMsg(d.message)
          return false
        }
      }
      return true
    } catch (err) {
      console.error('Coverage check failed:', err)
      return true // Proceed anyway if API fails? Or block? User says block if NO_COVERAGE.
    } finally {
      setIsCoverageLoading(false)
    }
  }

  const nextStep = async () => {
    setErrorMsg('')
    if (step === 2) {
      const ok = await checkCoverage()
      if (!ok) return
    }
    setStep(prev => prev + 1)
  }

  const prevStep = () => {
    setErrorMsg('')
    setStep(s => s - 1)
  }

  const handleSubmit = async () => {
    // Phase 1: Reject unsupported regions (though UI filters them, backend should be safe)
    if (!SUPPORTED_REGIONS.includes(selectedRegionName)) {
      setErrorMsg("Compliance evaluation is currently supported only for EU, India, and USA.")
      return
    }

    setIsSubmitting(true)
    setErrorMsg('')

    // Separate base columns from extended data
    const basePayload: any = {}
    const extendedPayload: any = {}

    Object.entries(answers).forEach(([key, value]) => {
      if (BASE_COLUMNS.includes(key)) {
        basePayload[key] = value
      } else {
        extendedPayload[key] = value
      }
    })

    try {
      const res = await fetch('/api/product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: name, 
          category, 
          price: parseFloat(price) || 99.99,
          regionId: regionId ? parseInt(regionId) : undefined,
          ...basePayload,
          extendedComplianceData: extendedPayload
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

  // Phase 7: Risk preview
  const getRiskPreview = () => {
    const risks: { msg: string; severity: 'high' | 'critical' }[] = []
    
    // Privacy Logic
    if (answers.collectsPersonalData && !answers.hasUserConsent && (selectedRegionName === 'Europe' || selectedRegionName === 'India')) {
      risks.push({ msg: `Privacy Violation — Personal data collection without explicit consent (${selectedRegionName === 'Europe' ? 'GDPR' : 'DPDP'})`, severity: 'critical' })
    }
    
    if (answers.usesAiDecisionMaking && !answers.humanReviewAI && selectedRegionName === 'Europe') {
      risks.push({ msg: 'AI Act Violation — Automated AI decisions without human review mechanism', severity: 'critical' })
    }

    if (answers.tracksUserBehavior && !answers.hasPrivacyPolicy) {
      risks.push({ msg: 'Transparency Risk — Behavioral tracking active without published privacy policy', severity: 'high' })
    }
    
    // Phase 6: Food + Alcohol/Tobacco -> High Risk / Strict
    if (category === 'Food') {
      if (answers.containsAlcohol) risks.push({ msg: 'High Risk (Alcohol) — Subject to strict age verification and labelling laws', severity: 'critical' })
      if (answers.containsTobacco || answers.containsTobaccoNicotine) risks.push({ msg: 'Critical Risk (Tobacco) — Tobacco consumables are heavily regulated or prohibited in some regions', severity: 'critical' })
    }

    if (category === 'Fintech' && selectedRegionName === 'India' && !answers.kycImplemented) {
      risks.push({ msg: 'RBI Violation — Mandatory KYC not implemented for financial product', severity: 'critical' })
    }

    if (selectedRegionName === 'Europe') {
      if (category === 'Food') {
        if (!answers.efsaCompliance || !answers.allergensLabeled || !answers.additivesApproved) {
          risks.push({ msg: 'EFSA Violation — Missing mandatory EU food labeling or additive approval', severity: 'critical' })
        }
        if (answers.containsAlcohol && (!answers.alcoholPercentageMentioned || !answers.ageRestrictionsApplied)) {
          risks.push({ msg: 'EU Alcohol Labeling Violation — Missing ABV percentage or age gating', severity: 'critical' })
        }
      }
      if (category === 'Fintech') {
        if (!answers.psd2Compliance || !answers.strongCustomerAuthentication) {
          risks.push({ msg: 'PSD2/SCA Violation — Missing strong authentication or secure API compliance', severity: 'critical' })
        }
      }
      if (category === 'Healthcare') {
        if (answers.isMedicalDevice && (!answers.mdrCompliance || !answers.safetyClinicalValidation)) {
          risks.push({ msg: 'EU MDR Violation — Missing medical device certification or safety validation', severity: 'critical' })
        }
      }
    }

    if (selectedRegionName === 'India' && category === 'Healthcare') {
      if (!answers.cdscoCompliance || !answers.medicalProductApproved) {
        risks.push({ msg: 'CDSCO Violation — Missing mandatory regulatory approval for medical products', severity: 'critical' })
      }
    }

    if (selectedRegionName === 'USA' && category === 'Healthcare') {
      if (!answers.hipaaCompliance || !answers.secureStorageAccessControl || !answers.dataEncrypted) {
        risks.push({ msg: 'HIPAA Violation — Missing patient data protection or secure storage controls', severity: 'critical' })
      }
    }

    if (category === 'Healthcare') {
      if (!answers.regulatoryApprovalAvailable) {
        risks.push({ msg: 'Regulatory Risk — General health regulatory approval not confirmed', severity: 'high' })
      }
      if (answers.storesMedicalRecords && !answers.patientDataProtected) {
        risks.push({ msg: 'Data Risk — Medical records stored without confirmed patient data protection', severity: 'critical' })
      }
    }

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

  if (submitResult) {
    const isCompliant = submitResult.status === 'COMPLIANT'
    return (
      <div className="container mx-auto max-w-3xl py-8 space-y-6">
        <div className="text-center space-y-4">
          <div className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center ${isCompliant ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
            {isCompliant ? <ShieldCheck className="w-10 h-10 text-emerald-500" /> : <ShieldAlert className="w-10 h-10 text-red-500" />}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Registration Summary</h1>
          <p className="text-muted-foreground">Product registration and compliance evaluation complete.</p>
        </div>

        <Card className="bg-card border-border shadow-sm overflow-hidden">
          <CardHeader className={`border-b py-4 ${isCompliant ? 'bg-emerald-500/5' : 'bg-red-500/5'}`}>
            <CardTitle className="flex items-center gap-2 text-base">
              Evaluation Status:
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${isCompliant ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-red-500/10 text-red-600 border border-red-500/20'}`}>
                {submitResult.status}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
             <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-3 bg-muted/30 rounded-lg">
                  <Label className="text-[10px] uppercase text-muted-foreground font-bold">Product</Label>
                  <p className="font-bold text-sm">{name}</p>
                </div>
                <div className="p-3 bg-muted/30 rounded-lg">
                  <Label className="text-[10px] uppercase text-muted-foreground font-bold">Region</Label>
                  <p className="font-bold text-sm">{selectedRegionName}</p>
                </div>
             </div>

            {submitResult.compliance_checks?.map((c: any, i: number) => (
              <div key={i} className={`p-4 rounded-lg border ${c.compliance_status === 'NON_COMPLIANT' ? 'border-red-500/20 bg-red-500/5' : 'border-emerald-500/20 bg-emerald-500/5'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm">{c.law_name} — {c.article}</span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${c.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-600' : 'bg-amber-500/10 text-amber-600'}`}>{c.severity}</span>
                </div>
                <p className="text-sm text-muted-foreground">{c.judge_verdict}</p>
                {c.engineering_fix && (
                  <p className="mt-2 text-xs font-mono text-emerald-600 bg-emerald-500/5 p-2 rounded border border-emerald-500/20">Action: {c.engineering_fix}</p>
                )}
              </div>
            ))}
            {(!submitResult.compliance_checks || submitResult.compliance_checks.length === 0) && isCompliant && (
              <div className="text-center py-6 text-emerald-600 font-semibold flex items-center justify-center gap-2">
                <ShieldCheck className="w-5 h-5" /> Product meets all evaluated regulatory standards.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-3 justify-center">
          <Link href="/products"><Button variant="outline" className="shadow-sm"><ArrowLeft className="w-4 h-4 mr-2" /> Back to Catalog</Button></Link>
          <Button onClick={() => { setSubmitResult(null); setStep(0); setName(''); setCategory(''); setPrice('99.99'); setAnswers({}) }} className="shadow-sm">
            <Package className="w-4 h-4 mr-2" /> Register New Product
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Package className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight uppercase">Product Registration</h1>
            <p className="text-sm text-muted-foreground font-medium">Deep-Compliance Category & Region Aware Flow</p>
          </div>
        </div>
        <Link href="/products"><Button variant="outline" className="shadow-sm"><ArrowLeft className="w-4 h-4 mr-2" /> Cancel</Button></Link>
      </div>

      <div className="relative mb-8">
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

      <Card className="bg-card border-border shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/10 border-b py-5">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Step {step + 1}: {STEPS[step]}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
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
                <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Target Region (Evaluation Supported: EU, India, USA)</Label>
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

          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">Answer category-specific questions for <strong>{CATEGORIES.find(c => c.id === category)?.label}</strong>.</p>
                <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-1 rounded-full uppercase">Step 2: Analysis</span>
              </div>
              {visibleStep1Questions.length > 0 ? (
                <div className="grid grid-cols-1 gap-3">
                  {visibleStep1Questions.map(q => (
                    <ToggleCard key={q.id} id={q.id} label={q.label} checked={!!answers[q.id]} />
                  ))}
                </div>
              ) : (
                <p className="text-center py-8 text-muted-foreground">Please select a category first.</p>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">Region-specific compliance for <strong>{selectedRegionName}</strong>.</p>
                <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-1 rounded-full uppercase">Step 3: Regulation</span>
              </div>
              {visibleStep2Questions.length > 0 ? (
                <div className="grid grid-cols-1 gap-3">
                  {visibleStep2Questions.map(attr => (
                    <ToggleCard key={attr.id} id={attr.id} label={attr.label} checked={!!answers[attr.id]} />
                  ))}
                </div>
              ) : (
                <p className="text-center py-8 text-muted-foreground">No specific regional rules found for this selection.</p>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground border-b pb-2">Product Summary</h3>
                  <div className="space-y-2 text-sm p-4 bg-muted/20 rounded-xl">
                    <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span className="font-bold">{name}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Category</span><span className="font-bold">{CATEGORIES.find(c => c.id === category)?.label}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Region</span><span className="font-bold text-primary">{selectedRegionName}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Price</span><span className="font-bold">${parseFloat(price).toFixed(2)}</span></div>
                    {coverageStatus && (
                      <div className="flex justify-between border-t pt-2 mt-2">
                        <span className="text-muted-foreground">Compliance Coverage</span>
                        <span className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase ${
                          coverageStatus.coverage === 'FULL_COVERAGE' ? 'bg-emerald-100 text-emerald-700' : 
                          coverageStatus.coverage === 'PARTIAL_COVERAGE' ? 'bg-amber-100 text-amber-700' : 
                          'bg-red-100 text-red-700'
                        }`}>
                          {coverageStatus.coverage.replace('_', ' ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="font-bold text-sm uppercase tracking-wider text-muted-foreground border-b pb-2">Compliance Points</h3>
                  <div className="space-y-1.5 text-sm max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                    {Object.entries(answers).filter(([, v]) => v).map(([k]) => (
                      <div key={k} className="flex items-center gap-2 text-emerald-600 bg-emerald-500/5 p-1.5 rounded-lg border border-emerald-500/10">
                        <Check className="w-3 h-3 shrink-0" />
                        <span className="text-[10px] font-bold uppercase tracking-tight">{k.replace(/([A-Z])/g, ' $1').trim()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {getRiskPreview().length > 0 && (
                <div className="p-5 bg-amber-500/5 border border-amber-500/20 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-amber-600 font-bold text-sm uppercase tracking-wide">
                    <AlertTriangle className="w-4 h-4" /> Compliance Intelligence Preview
                  </div>
                  <div className="space-y-2">
                    {getRiskPreview().map((r, i) => (
                      <div key={i} className={`p-3 rounded-lg text-xs font-medium flex gap-3 items-start border ${r.severity === 'critical' ? 'bg-red-500/10 text-red-700 border-red-500/20' : 'bg-amber-500/10 text-amber-700 border-amber-500/20'}`}>
                        {r.severity === 'critical' ? <ShieldAlert className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                        <span>{r.msg}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {coverageStatus?.coverage === 'PARTIAL_COVERAGE' && (
                <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl flex items-start gap-3 text-amber-700 text-sm font-medium italic">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{coverageStatus.message}</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3 text-red-600 text-sm font-bold">
                  <XCircle className="w-5 h-5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          )}
        </CardContent>
        <div className="bg-muted/30 border-t p-5 flex justify-between">
          <Button variant="outline" disabled={step === 0 || isSubmitting} onClick={prevStep} className="shadow-sm">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button disabled={!canProceed() || isSubmitting || isCoverageLoading} onClick={nextStep} className="shadow-sm min-w-[120px]">
              {isCoverageLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Continue'}
            </Button>
          ) : (
            <Button disabled={isSubmitting} onClick={handleSubmit} className="shadow-sm min-w-[150px]">
              {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Evaluating...</> : 'Finalize & Submit'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  )
}
