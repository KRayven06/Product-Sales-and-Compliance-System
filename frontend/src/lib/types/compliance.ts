export type Region = 'EU' | 'US' | 'IN' | 'GLOBAL'

export interface Law {
  id: string
  name: string
  article: string
  description: string
  requirement: string
  violationTriggers: string[]
  region: Region
}

export interface ExtractedFeature {
  id: string
  name: string
  description: string
  collectsPersonalData: boolean
  storesBiometricData: boolean
  performsAutomatedDecisions: boolean
  usesThirdPartyAPIs: boolean
  tracksUserBehavior: boolean
}

export type Severity = 'low' | 'moderate' | 'high' | 'critical'

export interface ComplianceViolation {
  id: string
  featureId: string
  featureName: string
  lawId: string
  lawName: string
  article: string
  explanation: string
  evidence: string
  severity: Severity
  validatedByCritic: boolean
  criticNotes?: string
  remedyHint?: string
}

export interface ComplianceReport {
  id: string
  productName: string
  timestamp: string
  overallScore: number
  confidenceScore: number
  riskLevel: string
  totalFeaturesAnalyzed: number
  violations: ComplianceViolation[]
  regions: Region[]
  anonymized: boolean
}

export interface ReportHistoryItem {
  id: string
  timestamp: string
  score: number
  violationsCount: number
  featuresAdded: string[]
}
