import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';

export const getRiskDashboardSummary = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  
  // 1. Total Open Cases
  const [openCasesRows] = await pool.query<any[]>('SELECT COUNT(*) as count FROM COMPLIANCE_CASE WHERE status NOT IN ("CLOSED", "RESOLVED", "REJECTED")');
  
  // 2. Cases by Severity
  const [severityRows] = await pool.query('SELECT severity, COUNT(*) as count FROM COMPLIANCE_CASE WHERE status NOT IN ("CLOSED", "RESOLVED", "REJECTED") GROUP BY severity');
  
  // 3. Cases by Domain
  const [domainRows] = await pool.query(`
    SELECT d.name as domain, COUNT(c.case_id) as count 
    FROM COMPLIANCE_CASE c
    JOIN RKMS_Regulation_Version rv ON c.regulation_version_id = rv.version_id
    JOIN RKMS_Regulation r ON rv.regulation_id = r.regulation_id
    JOIN RKMS_Domain d ON r.domain_id = d.domain_id
    WHERE c.status NOT IN ('CLOSED', 'RESOLVED', 'REJECTED')
    GROUP BY d.name
  `);
  
  // 4. Overdue Cases
  const [overdueRows] = await pool.query<any[]>('SELECT COUNT(*) as count FROM COMPLIANCE_CASE WHERE status NOT IN ("CLOSED", "RESOLVED", "REJECTED") AND due_date < CURRENT_DATE()');
  
  // 5. Avg Resolution Time (in days)
  const [resolutionRows] = await pool.query<any[]>(`
    SELECT AVG(DATEDIFF(closed_at, created_at)) as avg_days 
    FROM COMPLIANCE_CASE 
    WHERE status IN ('CLOSED', 'RESOLVED') AND closed_at IS NOT NULL
  `);

  res.json({
    success: true,
    data: {
      totalOpenCases: openCasesRows[0].count,
      casesBySeverity: severityRows,
      casesByDomain: domainRows,
      overdueCases: overdueRows[0].count,
      avgResolutionDays: resolutionRows[0].avg_days ? Math.round(resolutionRows[0].avg_days) : 0
    }
  });
});

export const getProductComplianceTimeline = asyncHandler(async (req: Request, res: Response) => {
  const { productId } = req.params;
  const pool = getDb();
  
  const [timeline] = await pool.query(`
    -- Document status transitions (UPLOADED, OCR events)
    SELECT 
      CASE dsh.new_status
        WHEN 'UPLOADED' THEN 'DOCUMENT_UPLOADED'
        WHEN 'OCR_PENDING' THEN 'OCR_STARTED'
        WHEN 'OCR_COMPLETED' THEN 'OCR_COMPLETED'
        WHEN 'NORMALIZED' THEN 'PARSER_COMPLETED'
        WHEN 'READY_FOR_COMPLIANCE' THEN 'CANONICAL_MAPPING_COMPLETED'
        WHEN 'COMPLIANCE_RUNNING' THEN 'RULES_EVALUATING'
        WHEN 'COMPLIANCE_COMPLETED' THEN 'RULES_EVALUATED'
        ELSE dsh.new_status
      END as event_type,
      dsh.changed_at as timestamp,
      'system' as actor,
      CONCAT('Document #', dsh.document_id) as entity,
      CONCAT(dsh.reason, ' (', COALESCE(dsh.old_status, 'N/A'), ' → ', dsh.new_status, ')') as description
    FROM DOCUMENT_STATUS_HISTORY dsh
    JOIN Document d ON dsh.document_id = d.document_id
    WHERE d.product_id = ?
    
    UNION ALL
    
    -- Regulation matched (from evaluation trace)
    SELECT 
      'REGULATION_MATCHED' as event_type,
      cet.reg_matching_end_time as timestamp,
      'system' as actor,
      CONCAT('Evaluation #', cet.evaluation_id) as entity,
      CONCAT('Matched ', cet.matched_regulations, ' regulation(s)') as description
    FROM COMPLIANCE_EVALUATION_TRACE cet
    WHERE cet.product_id = ? AND cet.reg_matching_end_time IS NOT NULL
    
    UNION ALL
    
    -- Rules evaluated (from evaluation trace)
    SELECT 
      'RULES_EVALUATED' as event_type,
      cet.rule_eval_end_time as timestamp,
      'system' as actor,
      CONCAT('Evaluation #', cet.evaluation_id) as entity,
      CONCAT('Evaluated ', cet.executed_rules, ' rules. Passed: ', cet.passed_rules, ', Failed: ', cet.failed_rules) as description
    FROM COMPLIANCE_EVALUATION_TRACE cet
    WHERE cet.product_id = ? AND cet.rule_eval_end_time IS NOT NULL
    
    UNION ALL
    
    -- Report generated
    SELECT 
      'REPORT_GENERATED' as event_type, 
      cr.timestamp as timestamp, 
      'system' as actor,
      CONCAT('Report #', cr.report_id) as entity,
      CONCAT('Compliance Report generated. Status: ', cr.status, ', Score: ', cr.score) as description 
    FROM Compliance_Report cr WHERE cr.product_id = ?
    
    UNION ALL
    
    -- Case created
    SELECT 
      'CASE_CREATED' as event_type, 
      c.created_at as timestamp,
      'system' as actor,
      CONCAT('Case #', c.case_id) as entity,
      CONCAT('Case created: ', c.title, ' [', c.severity, ']') as description 
    FROM COMPLIANCE_CASE c WHERE c.product_id = ?
    
    UNION ALL
    
    -- Case history (assigned, resolved, closed)
    SELECT 
      CASE ch.new_status
        WHEN 'IN_PROGRESS' THEN 'CASE_ASSIGNED'
        WHEN 'RESOLVED' THEN 'CASE_RESOLVED'
        WHEN 'CLOSED' THEN 'CASE_CLOSED'
        ELSE CONCAT('CASE_', ch.new_status)
      END as event_type,
      ch.timestamp as timestamp,
      COALESCE(u.username, 'system') as actor,
      CONCAT('Case #', ch.case_id) as entity,
      CONCAT(COALESCE(ch.reason, 'Status changed'), ' (', COALESCE(ch.old_status, 'N/A'), ' → ', ch.new_status, ')') as description
    FROM COMPLIANCE_CASE_HISTORY ch
    JOIN COMPLIANCE_CASE c ON ch.case_id = c.case_id
    LEFT JOIN Users u ON ch.changed_by = u.user_id
    WHERE c.product_id = ?
    
    ORDER BY timestamp DESC
  `, [productId, productId, productId, productId, productId, productId]);
  
  res.json({ success: true, data: timeline });
});
