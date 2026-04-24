import { getDb, saveDb } from '../database/connection'
import { ComplianceReport, ReportHistoryItem } from '../types/compliance'

/**
 * Compliance Monitoring and History Service
 * Stores past reports and tracks improvements — backed by SQL database.
 */
export class MonitoringService {

  /**
   * Saves a finalized report and its violations to the database.
   */
  public saveReport(productId: string, report: ComplianceReport): void {
    const db = getDb()

    // Insert compliance report
    db.run(
      `INSERT INTO compliance_reports (id, product_name, timestamp, overall_score, confidence_score, risk_level, total_features_analyzed, regions, anonymized)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        report.id,
        report.productName,
        report.timestamp,
        report.overallScore,
        report.confidenceScore,
        report.riskLevel,
        report.totalFeaturesAnalyzed,
        JSON.stringify(report.regions),
        report.anonymized ? 1 : 0
      ]
    )

    // Insert each violation
    for (const v of report.violations) {
      db.run(
        `INSERT INTO violations (id, report_id, feature_id, feature_name, law_id, law_name, article, explanation, evidence, severity, validated_by_critic, critic_notes, remedy_hint)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          v.id, report.id, v.featureId, v.featureName, v.lawId,
          v.lawName, v.article, v.explanation, v.evidence,
          v.severity, v.validatedByCritic ? 1 : 0,
          v.criticNotes || null, v.remedyHint || null
        ]
      )
    }

    // Insert into report_history
    db.run(
      `INSERT INTO report_history (id, product_name, timestamp, score, violations_count, features_added)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        report.id,
        productId,
        report.timestamp,
        report.overallScore,
        report.violations.length,
        JSON.stringify(['Analysis run'])
      ]
    )

    // Persist to disk
    saveDb()
  }

  /**
   * Retrieves chronological compliance history for a product.
   */
  public getProductHistory(productId: string): ReportHistoryItem[] {
    const db = getDb()

    const results = db.exec(
      `SELECT id, timestamp, score, violations_count, features_added
       FROM report_history
       WHERE product_name = ?
       ORDER BY timestamp ASC`,
      [productId]
    )

    if (results.length === 0) return []

    return results[0].values.map(row => ({
      id: row[0] as string,
      timestamp: row[1] as string,
      score: row[2] as number,
      violationsCount: row[3] as number,
      featuresAdded: JSON.parse((row[4] as string) || '[]')
    }))
  }
}

export const monitorService = new MonitoringService()
