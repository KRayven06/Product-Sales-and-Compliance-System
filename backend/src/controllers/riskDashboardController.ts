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
    SELECT 
      'CASE_CREATED' as event_type, 
      c.created_at as timestamp, 
      CONCAT('Case created for rule ', c.rule_id) as description 
    FROM COMPLIANCE_CASE c WHERE c.product_id = ?
    
    UNION ALL
    
    SELECT 
      'REPORT_GENERATED' as event_type, 
      cr.timestamp as timestamp, 
      CONCAT('Compliance Report generated with score ', cr.score) as description 
    FROM Compliance_Report cr WHERE cr.product_id = ?
    
    ORDER BY timestamp DESC
  `, [productId, productId]);
  
  res.json({ success: true, data: timeline });
});
