export interface ComplianceReportDTO {
  productId: number;
  productDisplayId?: number;
  productName: string;
  reportId: number;
  executiveSummary: ExecutiveSummaryDTO;
  applicableRegulations: ApplicableRegulationDTO[];
  evaluatedRules: RuleEvaluationDTO[];
  documents: DocumentHealthDTO[];
  timeline: TimelineEventDTO[];
  cases: CaseDTO[];
  decisionConfidence?: number;
  pipelineResults?: Record<string, any>;
}

export interface ExecutiveSummaryDTO {
  status: string;
  score: number;
  rulesEvaluated: number;
  passedCount: number;
  failedCount: number;
  warningsCount: number;
  criticalIssues: number;
  timestamp: string;
  version: string;
}

export interface ApplicableRegulationDTO {
  regulationName: string;
  version: string;
  regionName: string;
  domainName: string;
  effectiveDate: string;
  status: string;
}

export interface RuleEvaluationDTO {
  ruleId: number;
  ruleName: string;
  regulationName: string;
  status: string;
  severity: string;
  scoreContribution: number;
  evidenceUsed: string[];
  matchedOcrSnippet: string | null;
  reason: string;
  recommendation: string | null;
  traceability: {
    requirementName: string;
    clauseNumber: string;
    operator: string;
    expectedValue: string;
    actualValue: string | null;
  };
}

export interface DocumentHealthDTO {
  documentId: number;
  documentName: string;
  documentType: string;
  status: string;
  ocrConfidence: number | null;
  pageCount: number;
  matchedRules: string[];
  failedRules: string[];
  warnings?: string[];
}

export interface TimelineEventDTO {
  eventId: string;
  date: string;
  title: string;
  description: string;
  type: 'UPLOAD' | 'OCR' | 'RULE_EVAL' | 'REPORT' | 'AUDIT' | 'CASE';
  status?: string;
  actor?: string;
}

export interface CaseDTO {
  caseId: number;
  title: string;
  status: string;
  severity: string;
  dueDate: string | null;
  ownerName: string | null;
}
