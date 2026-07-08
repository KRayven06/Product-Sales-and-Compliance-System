import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';

function getComplianceSummaryQuery() {
  return `
    SELECT 
      p.product_id, p.product_name, p.description, p.category, p.price, p.region_id, p.created_at,
      r.region_name as applicable_regions,
      COUNT(DISTINCT cd.compliance_id) as rule_count,
      SUM(CASE WHEN cd.status = 'NON_COMPLIANT' THEN 1 ELSE 0 END) as violations_count,
      CASE
        WHEN SUM(CASE WHEN cd.status = 'NON_COMPLIANT' THEN 1 ELSE 0 END) > 0 THEN 'NON_COMPLIANT'
        WHEN COUNT(cd.compliance_id) = 0 THEN 'PENDING'
        ELSE 'COMPLIANT'
      END as compliance_status,
      MAX(CASE WHEN cd.status = 'NON_COMPLIANT' AND c_rule.severity = 'CRITICAL' THEN 4
               WHEN cd.status = 'NON_COMPLIANT' AND c_rule.severity = 'HIGH' THEN 3
               WHEN cd.status = 'NON_COMPLIANT' AND c_rule.severity = 'MEDIUM' THEN 2
               ELSE 1 END) as severity_level
    FROM Product p
    LEFT JOIN Region r ON p.region_id = r.region_id
    LEFT JOIN Compliance_Detail cd ON p.product_id = cd.product_id
    LEFT JOIN Compliance_Rule c_rule ON cd.rule_id = c_rule.rule_id
    GROUP BY p.product_id
  `;
}

export const getComplianceRecords = asyncHandler(async (req: Request, res: Response) => {
  const { status, severity, search } = req.query;
  const pool = getDb();
  
  let baseQuery = `
    SELECT 
        COALESCE(cd.compliance_id, CONCAT('virtual-', p.product_id)) as compliance_id,
        p.product_id, p.product_name,
        COALESCE(lk.law_name, 'All Applicable Rules') as regulation_name,
        COALESCE(lk.law_name, 'Clearance') as rule_name,
        COALESCE(cd.status, (SELECT compliance_status FROM (${getComplianceSummaryQuery()}) sub WHERE sub.product_id = p.product_id)) as status,
        COALESCE(cd.check_date, p.created_at) as check_date,
        COALESCE(cd.notes, 'No violations detected. Product meets all regional regulatory requirements.') as rule_violated,
        COALESCE(c_rule.description, 'System automatically verified all active compliance policies.') as description,
        COALESCE(c_rule.severity, 'NONE') as severity,
        cd.analyst_findings, cd.critic_validation, cd.judge_verdict, cd.confidence_score,
        lk.engineering_fix, lk.citation
    FROM Compliance_Detail cd
    RIGHT JOIN Product p ON cd.product_id = p.product_id
    LEFT JOIN Compliance_Rule c_rule ON cd.rule_id = c_rule.rule_id
    LEFT JOIN Legal_Knowledge lk ON c_rule.law_id = lk.law_id
  `;
  
  let whereClauses: string[] = [];
  let queryParams: any[] = [];

  let wrapperQuery = `WITH ComplianceResults AS (${baseQuery}) SELECT * FROM ComplianceResults`;

  if (status && status !== 'ALL') {
    whereClauses.push(`status = ?`);
    queryParams.push(status);
  }
  if (severity && severity !== 'ALL') {
    whereClauses.push(`severity = ?`);
    queryParams.push(severity);
  }
  if (search) {
    whereClauses.push(`(LOWER(product_name) LIKE LOWER(?) OR LOWER(regulation_name) LIKE LOWER(?) OR LOWER(rule_name) LIKE LOWER(?))`);
    const searchStr = `%${search}%`;
    queryParams.push(searchStr, searchStr, searchStr);
  }

  if (whereClauses.length > 0) wrapperQuery += ` WHERE ` + whereClauses.join(' AND ');
  wrapperQuery += ` ORDER BY check_date DESC`;

  const [rows] = await pool.query(wrapperQuery, queryParams);
  res.json({ success: true, data: rows });
});

export const getComplianceCoverage = asyncHandler(async (req: Request, res: Response) => {
  const { category, regionId } = req.query;
  if (!category || !regionId) {
    res.status(400);
    throw new Error('Category and regionId are required');
  }

  const pool = getDb();
  const [laws] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT law_id FROM Legal_Knowledge 
    WHERE (category = ? OR category IS NULL) 
    AND region = (SELECT region_name FROM Region WHERE region_id = ?)
  `, [category, regionId]);

  if (laws.length === 0) {
    return res.json({ 
      success: true, coverage: 'NO_COVERAGE', details: { laws: 0, rules: 0 },
      message: 'Compliance cannot be evaluated due to insufficient regulatory data.'
    });
  }

  const lawIds = laws.map(l => l.law_id);
  const [rules] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT rule_id FROM Compliance_Rule WHERE law_id IN (?)`, [lawIds]
  );

  const lawsCount = laws.length;
  const rulesCount = rules.length;
  let coverage = 'FULL_COVERAGE';
  if (lawsCount >= 1 && rulesCount < 3) coverage = 'PARTIAL_COVERAGE';

  res.json({
    success: true, coverage, details: { laws: lawsCount, rules: rulesCount },
    message: coverage === 'PARTIAL_COVERAGE' 
      ? 'Compliance coverage for this category and region is limited. Results may not be fully accurate.'
      : 'Sufficient regulatory data available.'
  });
});
