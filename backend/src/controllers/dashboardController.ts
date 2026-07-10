import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';

function getComplianceSummaryQuery() {
  return `
    SELECT 
      p.product_id, p.product_name, p.description, p.category, p.price, p.region_id, p.created_at,
      r.region_name as applicable_regions,
      COALESCE(ah.rules_evaluated, 0) as rule_count,
      COALESCE(ah.violations_found, 0) as violations_count,
      COALESCE(cr.status, 'PENDING') as compliance_status,
      1 as severity_level
    FROM Product p
    LEFT JOIN Region r ON p.region_id = r.region_id
    LEFT JOIN (
      SELECT cr1.product_id, cr1.status
      FROM Compliance_Report cr1
      INNER JOIN (
          SELECT product_id, MAX(timestamp) as max_time
          FROM Compliance_Report
          GROUP BY product_id
      ) cr2 ON cr1.product_id = cr2.product_id AND cr1.timestamp = cr2.max_time
    ) cr ON p.product_id = cr.product_id
    LEFT JOIN (
      SELECT ah1.product_id, ah1.rules_evaluated, ah1.violations_found
      FROM Analysis_History ah1
      INNER JOIN (
          SELECT product_id, MAX(timestamp) as max_time
          FROM Analysis_History
          GROUP BY product_id
      ) ah2 ON ah1.product_id = ah2.product_id AND ah1.timestamp = ah2.max_time
    ) ah ON p.product_id = ah.product_id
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
