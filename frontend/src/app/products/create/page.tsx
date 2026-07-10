"use client"

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, ArrowLeft, Loader2, Check, Cpu, UtensilsCrossed, Landmark, Activity, UploadCloud, FileText, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { NumberInput } from "@/components/ui/number-input"
import { DocumentUploader } from "@/components/ui/document-uploader"
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useToast } from "@/components/ui/toast"

const STEPS = ['Basic Info', 'Business Info', 'Upload Documents', 'Review & Submit']

const CATEGORY_ICONS: Record<string, any> = { SaaS: Cpu, Food: UtensilsCrossed, Healthcare: Activity, Fintech: Landmark }

const CATEGORIES = [
  { id: 'SaaS', label: 'Software / SaaS Product', desc: 'Cloud software, AI tools, automation platforms' },
  { id: 'Food', label: 'Food & Beverage Product', desc: 'Consumables, packaged food, beverages' },
  { id: 'Healthcare', label: 'Healthcare / Pharma Product', desc: 'Medical devices, pharma, health apps' },
  { id: 'Fintech', label: 'Financial / Fintech Product', desc: 'Payments, banking, financial services' },
]

const SUPPORTED_REGIONS = [
  { id: 1, name: 'Europe' },
  { id: 2, name: 'India' },
  { id: 3, name: 'USA' },
  { id: 4, name: 'Global' }
]

// Dynamic Business Info Fields based on Category with Regex validation
const BUSINESS_FIELDS: Record<string, { id: string; label: string; placeholder: string; pattern?: RegExp; errorMessage?: string }[]> = {
  Healthcare: [
    { id: 'drugType', label: 'Drug / Device Type', placeholder: 'e.g. Schedule H Prescription Drug' },
    { id: 'activeIngredients', label: 'Active Ingredients', placeholder: 'e.g. Paracetamol 500mg' },
    { id: 'batchFormat', label: 'Batch Number', placeholder: 'e.g. ABC240701', pattern: /^[A-Z]{3}\d{6}$/, errorMessage: 'Must be 3 uppercase letters followed by 6 digits (e.g. ABC240701)' },
  ],
  Food: [
    { id: 'fssaiLicenseNumber', label: 'FSSAI License Number (If India)', placeholder: '14-digit FSSAI Number', pattern: /^\d{14}$/, errorMessage: 'Must be exactly 14 digits' },
    { id: 'ingredients', label: 'List of Ingredients', placeholder: 'e.g. Sugar, Water, Cocoa' },
    { id: 'allergens', label: 'Allergens', placeholder: 'e.g. Peanuts, Dairy, Gluten' },
    { id: 'packagingType', label: 'Packaging Type', placeholder: 'e.g. Tetra Pak, Glass Bottle' },
  ],
  Fintech: [
    { id: 'paymentProcessing', label: 'Payment Processing Flow', placeholder: 'e.g. via Razorpay / Stripe' },
    { id: 'kycProcess', label: 'KYC / Onboarding Process', placeholder: 'e.g. Aadhaar eKYC, Video KYC' },
  ],
  SaaS: [
    { id: 'dataRetention', label: 'Data Retention Policy', placeholder: 'e.g. 30 days after deletion' },
    { id: 'userDataCollected', label: 'User Data Collected', placeholder: 'e.g. Name, Email, IP Address' },
    { id: 'hostingRegion', label: 'Cloud Hosting Region(s)', placeholder: 'e.g. AWS ap-south-1 (Mumbai)' },
  ]
}

// Allowed Document Types per Category
const DOCUMENT_TYPES: Record<string, string[]> = {
  Healthcare: ['Manufacturing License', 'Product Labels', 'GMP Certificate', 'CDSCO Registration', 'Certificate of Analysis'],
  Food: ['FSSAI Certificate', 'Nutrition Sheet', 'Lab Test', 'Packaging Artwork'],
  Fintech: ['Security Audit', 'KYC Policy', 'PCI Report', 'Risk Assessment'],
  SaaS: ['Privacy Policy', 'ISO Certificate', 'SOC2 Report', 'Data Flow Diagram', 'Pen Test']
}

const MANDATORY_DOCUMENTS: Record<string, string[]> = {
  Healthcare: ['Manufacturing License', 'Product Labels', 'GMP Certificate'],
  Food: ['FSSAI Certificate', 'Nutrition Sheet'],
  Fintech: ['Security Audit', 'Privacy Policy'],
  SaaS: ['Privacy Policy', 'ISO Certificate']
}

export default function CreateProductPage() {
  const router = useRouter()
  const { toast } = useToast()
  
  const [currentStep, setCurrentStep] = useState(0)
  const [loading, setLoading] = useState(false)
  
  // Basic Info
  const [productName, setProductName] = useState('')
  const [category, setCategory] = useState('')
  const [price, setPrice] = useState<number | undefined>(undefined)
  const [regionId, setRegionId] = useState<string>('')
  const [companyName, setCompanyName] = useState('')
  const [productType, setProductType] = useState('')
  const [website, setWebsite] = useState('')
  const [version, setVersion] = useState('')
  const [releaseDate, setReleaseDate] = useState('')

  // Business Info
  const [businessInfo, setBusinessInfo] = useState<Record<string, string>>({})
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  
  // Documents
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, any>>({})

  const handleNext = () => {
    if (currentStep === 0) {
      if (!productName || !category || price === undefined || !regionId) {
        toast({ title: "Missing Fields", description: "Please fill all required basic information.", variant: "destructive" })
        return
      }
      if (productName.length < 3) {
        toast({ title: "Validation Error", description: "Product name must be at least 3 characters.", variant: "destructive" })
        return
      }
      if (website && !/^https?:\/\/.*/.test(website)) {
        toast({ title: "Validation Error", description: "Website must be a valid HTTPS URL.", variant: "destructive" })
        return
      }
      if (releaseDate && new Date(releaseDate) > new Date()) {
        toast({ title: "Validation Error", description: "Release Date cannot be in the future.", variant: "destructive" })
        return
      }
    } else if (currentStep === 1) {
      const fields = BUSINESS_FIELDS[category] || []
      const errors: Record<string, string> = {}
      let hasError = false
      fields.forEach(f => {
        const val = businessInfo[f.id] || ''
        if (f.pattern && val && !f.pattern.test(val)) {
          errors[f.id] = f.errorMessage || 'Invalid format'
          hasError = true
        }
      })
      setFieldErrors(errors)
      if (hasError) {
        toast({ title: "Validation Error", description: "Please fix the highlighted field errors.", variant: "destructive" })
        return
      }
    }
    setCurrentStep(p => Math.min(p + 1, STEPS.length - 1))
  }

  const handleBack = () => setCurrentStep(p => Math.max(p - 1, 0))

  const handleDocumentUpload = (docType: string, data: any) => {
    setUploadedDocs(prev => ({ ...prev, [docType]: data }))
  }

  const handleDocumentRemove = (docType: string) => {
    setUploadedDocs(prev => {
      const next = { ...prev }
      delete next[docType]
      return next
    })
  }

  const handleBusinessInfoChange = (id: string, value: string) => {
    setBusinessInfo(prev => ({ ...prev, [id]: value }))
    // Clear error on type
    if (fieldErrors[id]) {
      setFieldErrors(prev => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    }
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const payload = {
        productName,
        category,
        price,
        regionId: parseInt(regionId),
        extendedComplianceData: {
          companyName,
          productType,
          website,
          version,
          releaseDate,
          ...businessInfo,
          documentIds: Object.values(uploadedDocs).map((doc: any) => doc.documentId)
        }
      }

      const res = await fetch('/api/product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(r => r.json())

      if (res.success) {
        toast({
          title: "Product Created",
          description: "Compliance engine analysis complete.",
        })
        router.push(`/products/${res.data.productId}`)
      } else {
        toast({
          title: "Error",
          description: res.error || "Failed to create product",
          variant: "destructive"
        })
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "An unexpected error occurred.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const mandatory = MANDATORY_DOCUMENTS[category] || []
  const missingDocs = mandatory.filter(d => !uploadedDocs[d])

  return (
    <div className="flex-1 overflow-y-auto bg-background/50">
      <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-6">
        
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/products">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Register New Product</h1>
            <p className="text-muted-foreground text-sm">Enterprise compliance registration workflow</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between relative z-10">
            {STEPS.map((step, i) => (
              <div key={step} className="flex flex-col items-center gap-2 relative z-10 bg-background/50 px-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 text-sm font-medium transition-colors
                  ${i < currentStep ? 'bg-primary border-primary text-primary-foreground' : 
                    i === currentStep ? 'border-primary text-primary' : 'border-muted text-muted-foreground'}`}>
                  {i < currentStep ? <Check className="w-4 h-4" /> : i + 1}
                </div>
                <span className={`text-xs font-medium ${i <= currentStep ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {step}
                </span>
              </div>
            ))}
            <div className="absolute top-4 left-0 w-full h-[2px] bg-border -z-10" />
            <div 
              className="absolute top-4 left-0 h-[2px] bg-primary transition-all duration-300 -z-10"
              style={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }}
            />
          </div>
        </div>

        <Card>
          <CardContent className="p-6">
            
            {/* Step 0: Basic Info */}
            {currentStep === 0 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Product Name <span className="text-red-500">*</span></Label>
                      <Input value={productName} onChange={e => setProductName(e.target.value)} placeholder="e.g. CardioHealth Plus" />
                    </div>
                    <div className="space-y-2">
                      <Label>Company Name</Label>
                      <Input value={companyName} onChange={e => setCompanyName(e.target.value)} placeholder="e.g. Acme Pharma" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Price ($) <span className="text-red-500">*</span></Label>
                      <NumberInput 
                        value={price ?? ''}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setPrice(isNaN(val) ? undefined : val);
                        }}
                        min={0}
                        step={1}
                        placeholder="0.00"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Target Market (Region) <span className="text-red-500">*</span></Label>
                      <Select value={regionId} onValueChange={setRegionId}>
                        <SelectTrigger><SelectValue placeholder="Select primary region" /></SelectTrigger>
                        <SelectContent>
                          {SUPPORTED_REGIONS.map(r => (
                            <SelectItem key={r.id} value={r.id.toString()}>{r.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Website / URL</Label>
                      <Input value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://..." />
                    </div>
                    <div className="space-y-2">
                      <Label>Release Date</Label>
                      <Input type="date" value={releaseDate} onChange={e => setReleaseDate(e.target.value)} />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <Label>Product Category <span className="text-red-500">*</span></Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                      {CATEGORIES.map(cat => {
                        const Icon = CATEGORY_ICONS[cat.id]
                        return (
                          <div
                            key={cat.id}
                            onClick={() => setCategory(cat.id)}
                            className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all
                              ${category === cat.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                          >
                            <div className={`p-2 rounded-md shrink-0 ${category === cat.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-sm">{cat.label}</h3>
                              <p className="text-xs text-muted-foreground mt-1">{cat.desc}</p>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 1: Business Info */}
            {currentStep === 1 && category && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                <div>
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    Business Information ({category})
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Please provide detailed regulatory information required for compliance analysis.
                  </p>
                </div>
                
                <div className="space-y-4">
                  {BUSINESS_FIELDS[category]?.map(field => (
                    <div key={field.id} className="space-y-2">
                      <Label>{field.label} {field.pattern && <span className="text-red-500">*</span>}</Label>
                      <Textarea 
                        value={businessInfo[field.id] || ''}
                        onChange={(e) => handleBusinessInfoChange(field.id, e.target.value)}
                        placeholder={field.placeholder}
                        className={`min-h-[80px] ${fieldErrors[field.id] ? 'border-red-500' : ''}`}
                      />
                      {fieldErrors[field.id] && (
                        <p className="text-xs text-red-500 font-medium flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> {fieldErrors[field.id]}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: Documents */}
            {currentStep === 2 && category && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                <div>
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <UploadCloud className="w-5 h-5 text-primary" />
                    Supporting Evidence & Documents
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Select the documents you have available for upload to prove compliance.
                  </p>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {DOCUMENT_TYPES[category]?.map(doc => (
                    <DocumentUploader
                      key={doc}
                      documentType={doc}
                      isMandatory={mandatory.includes(doc)}
                      onUploadComplete={(data) => handleDocumentUpload(doc, data)}
                      onRemove={() => handleDocumentRemove(doc)}
                    />
                  ))}
                </div>
                
                <div className="bg-muted p-4 rounded-md flex gap-3 text-sm mt-4">
                  <Activity className="w-5 h-5 text-blue-500 shrink-0" />
                  <p className="text-muted-foreground">
                    Our compliance engine will automatically evaluate these documents against current regulations. Missing documents will heavily impact your compliance score.
                  </p>
                </div>
              </div>
            )}

            {/* Step 3: Review */}
            {currentStep === 3 && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                <div>
                  <h3 className="text-lg font-semibold">Review Submission</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    The Compliance Engine will evaluate your product against all applicable rules dynamically.
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-6 bg-muted/30 p-4 rounded-lg border">
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Product Summary</h4>
                    <ul className="space-y-2 text-sm">
                      <li><span className="text-muted-foreground">Name:</span> {productName}</li>
                      <li><span className="text-muted-foreground">Category:</span> {category}</li>
                      <li><span className="text-muted-foreground">Market:</span> {SUPPORTED_REGIONS.find(r => r.id.toString() === regionId)?.name}</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Evidence Attached</h4>
                    <ul className="space-y-1 text-sm list-disc pl-4">
                      {Object.keys(uploadedDocs).length > 0 ? Object.values(uploadedDocs).map((d: any) => (
                        <li key={d.documentType}>{d.documentType}: <span className="text-muted-foreground truncate block">{d.fileName}</span></li>
                      )) : <li className="text-orange-500 list-none -ml-4">No documents attached</li>}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between mt-8 pt-6 border-t">
              <Button variant="outline" onClick={handleBack} disabled={currentStep === 0 || loading}>
                Back
              </Button>
              {currentStep < STEPS.length - 1 ? (
                <Button onClick={handleNext}>Continue</Button>
              ) : (
                missingDocs.length > 0 ? (
                  <Button disabled variant="destructive" className="opacity-100 cursor-not-allowed text-xs sm:text-sm h-auto min-h-[40px] py-2 whitespace-normal">
                    <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
                    Missing Required: {missingDocs.join(', ')}
                  </Button>
                ) : (
                  <Button onClick={handleSubmit} disabled={loading}>
                    {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Run Compliance Analysis
                  </Button>
                )
              )}
            </div>

          </CardContent>
        </Card>
      </div>
    </div>
  )
}
