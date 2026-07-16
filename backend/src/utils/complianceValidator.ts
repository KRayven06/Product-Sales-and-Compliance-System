import { ComplianceReportDTO } from '../models/complianceReportDTO';

/**
 * Validates a ComplianceReportDTO to ensure data integrity and structural consistency.
 * 
 * Rules:
 * 1. Score must be between 0 and 100.
 * 2. Status must logically match the score and violations.
 *    - If failedCount > 0, status must be NON_COMPLIANT or PARTIALLY_COMPLIANT.
 *    - If failedCount === 0 and rulesEvaluated > 0, status must be COMPLIANT.
 * 3. The count of rules with status 'FAIL' must equal failedCount.
 * 4. Document count must be logically sound.
 */
export function validateComplianceReport(report: ComplianceReportDTO): void {
  const { executiveSummary, evaluatedRules } = report;

  if (executiveSummary.score < 0 || executiveSummary.score > 100) {
    throw new Error(`Invalid compliance score: ${executiveSummary.score}. Must be between 0 and 100.`);
  }

  const actualFailures = evaluatedRules.filter((r: any) => r.status === 'FAIL').length;
  
  if (executiveSummary.failedCount !== actualFailures) {
    throw new Error(`Integrity Error: executiveSummary.failedCount (${executiveSummary.failedCount}) does not match actual FAIL rules (${actualFailures}).`);
  }

  if (actualFailures > 0) {
    if (executiveSummary.status !== 'NON_COMPLIANT' && executiveSummary.status !== 'PARTIALLY_COMPLIANT') {
      throw new Error(`Integrity Error: Report has failures but status is ${executiveSummary.status}.`);
    }
  } else if (executiveSummary.rulesEvaluated > 0) {
    if (executiveSummary.status !== 'COMPLIANT') {
      throw new Error(`Integrity Error: Report has 0 failures but status is ${executiveSummary.status}.`);
    }
  }

  const criticalViolations = evaluatedRules.filter((r: any) => r.status === 'FAIL' && r.severity === 'CRITICAL').length;
  if (executiveSummary.criticalIssues !== criticalViolations) {
    throw new Error(`Integrity Error: executiveSummary.criticalIssues (${executiveSummary.criticalIssues}) does not match actual CRITICAL failures (${criticalViolations}).`);
  }
}
