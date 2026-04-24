import { ComplianceReport } from '../types/compliance'

/**
 * Report Generation Service
 * Orchestrates creating structured exports of compliance reports.
 */
export class ReportGenerator {

  /**
   * Generates a raw JSON payload mapping to compliance reporting structure.
   */
  public generateJSON(report: ComplianceReport): string {
    return JSON.stringify(report, null, 2)
  }

  /**
   * Generates a structural "Compliance Certificate" metadata object.
   */
  public generateCertificateToken(report: ComplianceReport): string {
    if (report.overallScore < 70) throw new Error('Cannot issue certificate for score < 70')
    const tokenPayload = Buffer.from(
      `${report.id}:${report.timestamp}:${report.overallScore}:verifiedByComplyAI`
    ).toString('base64')
    return tokenPayload
  }
}

export const reportGenService = new ReportGenerator()
