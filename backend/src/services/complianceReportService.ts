import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';
import { 
  ComplianceReportDTO, 
  ExecutiveSummaryDTO, 
  ApplicableRegulationDTO, 
  RuleEvaluationDTO, 
  DocumentHealthDTO, 
  TimelineEventDTO, 
  CaseDTO 
} from '../models/complianceReportDTO';
import { validateComplianceReport } from '../utils/complianceValidator';

export class ComplianceReportService {
  
  static async getComplianceReport(productId: number): Promise<ComplianceReportDTO | null> {
    const pool = getDb();

    // 1. Fetch Product and Latest Report
    const [productRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT p.*,
        (SELECT COUNT(*) FROM Product p2 
         WHERE IFNULL(p2.owner_id, 0) = IFNULL(p.owner_id, 0) 
         AND (p2.created_at < p.created_at OR (p2.created_at = p.created_at AND p2.product_id <= p.product_id))
        ) as display_id
       FROM Product p WHERE p.product_id = ?`, 
      [productId]
    );
    
    if (productRows.length === 0) return null;
    const product = productRows[0];

    const [reportRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT report_id, score, status, timestamp FROM Compliance_Report WHERE product_id = ? ORDER BY timestamp DESC LIMIT 1`,
      [productId]
    );

    if (reportRows.length === 0) {
      // Return empty report structure if no report exists
      return {
        productId: product.product_id,
        productDisplayId: product.display_id,
        productName: product.product_name,
        reportId: 0,
        executiveSummary: {
          status: 'PENDING',
          score: 0,
          rulesEvaluated: 0,
          passedCount: 0,
          failedCount: 0,
          warningsCount: 0,
          criticalIssues: 0,
          timestamp: new Date().toISOString(),
          version: '1.0'
        },
        applicableRegulations: [],
        evaluatedRules: [],
        documents: [],
        timeline: [],
        cases: []
      };
    }

    const report = reportRows[0];

    // 2. Fetch Evaluation Trace
    const [traceRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT evaluation_id, executed_rules, passed_rules, failed_rules, final_status, pipeline_results 
       FROM COMPLIANCE_EVALUATION_TRACE 
       WHERE product_id = ? ORDER BY start_time DESC LIMIT 1`,
      [productId]
    );
    const trace = traceRows.length > 0 ? traceRows[0] : null;
    const evaluationId = trace ? trace.evaluation_id : null;

    // 3. Fetch Rule Execution Logs
    let evaluatedRules: RuleEvaluationDTO[] = [];
    let criticalIssues = 0;
    
    if (evaluationId) {
      const [logRows] = await pool.query<mysql.RowDataPacket[]>(`
        SELECT 
          l.rule_id, l.rule_name, l.expected_value, l.actual_value, l.operator, l.status, l.reason, l.evidence_used, l.score_contribution,
          r.severity, r.recommendation, req.description as req_desc, c.clause_number, reg.name as reg_name
        FROM RULE_EXECUTION_LOG l
        JOIN RKMS_Rule r ON l.rule_id = r.rule_id
        JOIN RKMS_Requirement req ON r.req_id = req.req_id
        JOIN RKMS_Clause c ON req.clause_id = c.clause_id
        JOIN RKMS_Section s ON c.section_id = s.section_id
        JOIN RKMS_Regulation_Version rv ON s.version_id = rv.version_id
        JOIN RKMS_Regulation reg ON rv.regulation_id = reg.regulation_id
        WHERE l.evaluation_id = ?
      `, [evaluationId]);

      evaluatedRules = logRows.map(row => {
        if (row.severity === 'CRITICAL' && row.status === 'FAIL') {
          criticalIssues++;
        }
        
        // Parse evidence_used if it's JSON
        let evidence: string[] = [];
        if (Array.isArray(row.evidence_used)) {
          evidence = row.evidence_used;
        } else if (typeof row.evidence_used === 'string') {
          try {
             evidence = JSON.parse(row.evidence_used);
             if (!Array.isArray(evidence)) evidence = [evidence];
          } catch {
             evidence = row.evidence_used.split(',');
          }
        }
        
        return {
          ruleId: row.rule_id,
          ruleName: row.rule_name,
          regulationName: row.reg_name,
          status: row.status,
          severity: row.severity,
          scoreContribution: Number(row.score_contribution) || 0,
          evidenceUsed: evidence,
          matchedOcrSnippet: row.actual_value || null,
          reason: row.reason,
          recommendation: row.recommendation, // Data-driven from RKMS
          traceability: {
            requirementName: row.req_desc,
            clauseNumber: row.clause_number,
            operator: row.operator,
            expectedValue: row.expected_value,
            actualValue: row.actual_value
          }
        };
      });
    }

    // 4. Fetch Applicable Regulations via REGULATION_MATCHING_TRACE and Rule distinct regs
    let applicableRegulations: ApplicableRegulationDTO[] = [];
    if (evaluationId) {
       const [regRows] = await pool.query<mysql.RowDataPacket[]>(`
         SELECT DISTINCT reg.name as regulationName, v.version_string as version, r.region_name as regionName, d.name as domainName, v.effective_date as effectiveDate, v.status
         FROM RULE_EXECUTION_LOG l
         JOIN RKMS_Regulation_Version v ON l.version_id = v.version_id
         JOIN RKMS_Regulation reg ON v.regulation_id = reg.regulation_id
         JOIN Region r ON reg.region_id = r.region_id
         JOIN RKMS_Domain d ON reg.domain_id = d.domain_id
         WHERE l.evaluation_id = ?
       `, [evaluationId]);
       
       applicableRegulations = regRows.map(row => ({
         regulationName: row.regulationName,
         version: row.version,
         regionName: row.regionName,
         domainName: row.domainName,
         effectiveDate: row.effectiveDate,
         status: row.status
       }));
    }

    // 5. Fetch Documents & OCR Health
    const [docRows] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT d.document_id, d.original_filename, d.document_type, d.status, d.ocr_status, d.page_count, d.confidence_average
      FROM Document d
      WHERE d.product_id = ?
    `, [productId]);

    // Fetch Content Validation warnings
    const [ocrWarningRows] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT document_id, reason 
      FROM OCR_EVALUATION_TRACE 
      WHERE status = 'REJECTED' AND detected_key = 'Document Classification'
    `);
    const docWarningsMap = new Map<number, string[]>();
    ocrWarningRows.forEach(row => {
      if (!docWarningsMap.has(row.document_id)) docWarningsMap.set(row.document_id, []);
      docWarningsMap.get(row.document_id)!.push(row.reason);
    });

    const documents: DocumentHealthDTO[] = docRows.map(doc => {
      // Find rules mapping to this document
      const docRules = evaluatedRules.filter(r => r.evidenceUsed.some(e => e.includes(doc.original_filename)));
      const passedRules = docRules.filter(r => r.status === 'PASS').map(r => r.ruleName);
      const failedRules = docRules.filter(r => r.status === 'FAIL').map(r => r.ruleName);
      const docWarnings = docWarningsMap.get(doc.document_id) || [];
      const warnings = [
        ...docRules.filter(r => r.status === 'WARNING').map(r => `Rule Warning: ${r.ruleName}`),
        ...docWarnings
      ];
      
      let docHealthStatus = doc.status;
      if (doc.ocr_status === 'FAILED' || doc.status === 'FAILED') docHealthStatus = 'FAILED';
      else if (doc.ocr_status === 'COMPLETED' && doc.confidence_average && Number(doc.confidence_average) < 80) docHealthStatus = 'WARNING';
      else if (failedRules.length > 0) docHealthStatus = 'WARNING';
      
      return {
        documentId: doc.document_id,
        documentName: doc.original_filename,
        documentType: doc.document_type || 'Unknown',
        status: docHealthStatus,
        ocrConfidence: doc.confidence_average ? Number(doc.confidence_average) : null,
        pageCount: doc.page_count || 1,
        matchedRules: passedRules,
        failedRules,
        warnings
      };
    });

    // 6. Timeline Construction
    const timeline: TimelineEventDTO[] = [];
    
    // a. Audit Log (Product creation, etc.)
    const [auditRows] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT log_id, action_type, details, action_timestamp FROM Audit_Log WHERE table_name = 'Product' AND record_id = ?
    `, [productId]);
    auditRows.forEach(row => {
      timeline.push({
        eventId: `audit-${row.log_id}`,
        date: row.action_timestamp.toISOString(),
        title: `Product ${row.action_type}`,
        description: row.details,
        type: 'AUDIT',
        actor: 'System'
      });
    });

    // b. Document History
    const [docHistRows] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT h.history_id, h.new_status, h.reason, h.changed_at, d.original_filename
      FROM DOCUMENT_STATUS_HISTORY h
      JOIN Document d ON h.document_id = d.document_id
      WHERE d.product_id = ?
    `, [productId]);
    docHistRows.forEach(row => {
      let type: 'UPLOAD' | 'OCR' | 'RULE_EVAL' = 'UPLOAD';
      if (row.new_status.includes('OCR')) type = 'OCR';
      if (row.new_status.includes('COMPLIANCE')) type = 'RULE_EVAL';
      
      timeline.push({
        eventId: `dochist-${row.history_id}`,
        date: row.changed_at.toISOString(),
        title: `Document ${row.new_status}: ${row.original_filename}`,
        description: row.reason || `Status changed to ${row.new_status}`,
        type,
        status: row.new_status
      });
    });

    // c. Compliance Report History
    const [repRows] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT report_id, status, score, timestamp FROM Compliance_Report WHERE product_id = ?
    `, [productId]);
    repRows.forEach(row => {
      timeline.push({
        eventId: `report-${row.report_id}`,
        date: row.timestamp.toISOString(),
        title: `Compliance Report Generated`,
        description: `Score: ${row.score} - ${row.status}`,
        type: 'REPORT',
        status: row.status
      });
    });

    // d. Cases
    const [caseRows] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT case_id, title, status, severity, due_date, created_at, owner_id FROM COMPLIANCE_CASE WHERE product_id = ?
    `, [productId]);
    const cases: CaseDTO[] = caseRows.map(row => {
      timeline.push({
        eventId: `case-${row.case_id}`,
        date: row.created_at.toISOString(),
        title: `Case Created: ${row.title}`,
        description: `Severity: ${row.severity}`,
        type: 'CASE',
        status: row.status
      });
      return {
        caseId: row.case_id,
        title: row.title,
        status: row.status,
        severity: row.severity,
        dueDate: row.due_date ? row.due_date.toISOString() : null,
        ownerName: row.owner_id ? 'Assignee' : null
      };
    });

    // Sort timeline descending
    timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // 7. Executive Summary
    const executiveSummary: ExecutiveSummaryDTO = {
      status: report.status,
      score: Number(report.score) || 0,
      rulesEvaluated: trace ? trace.executed_rules : 0,
      passedCount: trace ? trace.passed_rules : 0,
      failedCount: trace ? trace.failed_rules : 0,
      warningsCount: evaluatedRules.filter(r => r.status === 'WARNING').length,
      criticalIssues,
      timestamp: report.timestamp.toISOString(),
      version: '1.0' // Assuming v1.0 engine
    };

    const finalReport: ComplianceReportDTO = {
      productId: product.product_id,
      productDisplayId: product.display_id,
      productName: product.product_name,
      reportId: report.report_id,
      executiveSummary,
      applicableRegulations,
      evaluatedRules,
      documents,
      timeline,
      cases
    };

    // Run structural and semantic validation on the generated DTO before returning
    try {
      validateComplianceReport(finalReport);
    } catch (e: any) {
      console.error(`[VALIDATION FAILED] ComplianceReportDTO validation failed for product ${productId}:`, e.message);
      // In a strict SSOT environment, we could throw here. 
      // For now, we will log the error so the frontend still receives it, but we prepend a warning string.
      finalReport.executiveSummary.status = 'DATA_INTEGRITY_ERROR';
    }

    return finalReport;
  }
}
