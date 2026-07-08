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

export const getDashboardSummary = asyncHandler(async (_req: Request, res: Response) => {
  const pool = getDb();
  const [rows] = await pool.query<mysql.RowDataPacket[]>(`
    WITH CS AS (${getComplianceSummaryQuery()})
    SELECT 
      COUNT(*) as total_products,
      SUM(CASE WHEN compliance_status = 'COMPLIANT' THEN 1 ELSE 0 END) as compliant,
      SUM(CASE WHEN compliance_status = 'NON_COMPLIANT' THEN 1 ELSE 0 END) as non_compliant,
      SUM(CASE WHEN compliance_status = 'PENDING' THEN 1 ELSE 0 END) as pending,
      SUM(violations_count) as violations,
      (SELECT COUNT(*) FROM Sale) as sales_count,
      (SELECT COALESCE(SUM(total_amount), 0) FROM Sale) as revenue
    FROM CS
  `);
  res.json({ success: true, data: rows[0] });
});

export const getGraphData = asyncHandler(async (_req: Request, res: Response) => {
  const pool = getDb();
  
  const [complianceChart] = await pool.query(`
    WITH CS AS (${getComplianceSummaryQuery()})
    SELECT compliance_status as status, COUNT(*) as count
    FROM CS
    GROUP BY compliance_status
  `);

  const [categoryChart] = await pool.query(`
    WITH CS AS (${getComplianceSummaryQuery()})
    SELECT category, compliance_status as status, COUNT(*) as count
    FROM CS
    GROUP BY category, compliance_status
  `);

  const [salesTrend] = await pool.query(`
    SELECT DATE(sale_date) as date, SUM(total_amount) as revenue
    FROM Sale
    GROUP BY DATE(sale_date)
    ORDER BY date ASC
  `);

  res.json({ success: true, data: { complianceChart, categoryChart, salesTrend } });
});
