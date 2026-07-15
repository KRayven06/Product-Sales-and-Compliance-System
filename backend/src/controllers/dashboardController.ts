import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';

function getComplianceSummaryQuery() {
  return `
    SELECT 
      p.product_id, p.product_name, p.description, p.category, p.price, p.region_id, p.created_at,
      r.region_name as applicable_regions,
      COALESCE(ah.executed_rules, 0) as rule_count,
      COALESCE(ah.failed_rules, 0) as violations_count,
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
      SELECT ah1.product_id, ah1.executed_rules, ah1.failed_rules
      FROM COMPLIANCE_EVALUATION_TRACE ah1
      INNER JOIN (
          SELECT product_id, MAX(start_time) as max_time
          FROM COMPLIANCE_EVALUATION_TRACE
          GROUP BY product_id
      ) ah2 ON ah1.product_id = ah2.product_id AND ah1.start_time = ah2.max_time
    ) ah ON p.product_id = ah.product_id
  `;
}

export const getDashboardSummary = asyncHandler(async (req: any, res: Response) => {
  const pool = getDb();
  const ownerCondition = req.user ? `WHERE p.owner_id = ${mysql.escape(req.user.id)}` : `WHERE p.owner_id IS NULL`;

  const getComplianceSummaryQueryIsolated = () => {
    return `
      SELECT 
        p.product_id, p.product_name, p.description, p.category, p.price, p.region_id, p.created_at,
        r.region_name as applicable_regions,
        COALESCE(ah.executed_rules, 0) as rule_count,
        COALESCE(ah.failed_rules, 0) as violations_count,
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
        SELECT ah1.product_id, ah1.executed_rules, ah1.failed_rules
        FROM COMPLIANCE_EVALUATION_TRACE ah1
        INNER JOIN (
            SELECT product_id, MAX(start_time) as max_time
            FROM COMPLIANCE_EVALUATION_TRACE
            GROUP BY product_id
        ) ah2 ON ah1.product_id = ah2.product_id AND ah1.start_time = ah2.max_time
      ) ah ON p.product_id = ah.product_id
      ${ownerCondition}
    `;
  }

  const [rows] = await pool.query<mysql.RowDataPacket[]>(`
    WITH CS AS (${getComplianceSummaryQueryIsolated()})
    SELECT 
      COUNT(*) as total_products,
      SUM(CASE WHEN compliance_status = 'COMPLIANT' THEN 1 ELSE 0 END) as compliant,
      SUM(CASE WHEN compliance_status = 'PARTIALLY_COMPLIANT' THEN 1 ELSE 0 END) as partially_compliant,
      SUM(CASE WHEN compliance_status = 'NON_COMPLIANT' THEN 1 ELSE 0 END) as non_compliant,
      SUM(CASE WHEN compliance_status = 'PENDING' THEN 1 ELSE 0 END) as pending,
      SUM(violations_count) as violations,
      (SELECT COUNT(DISTINCT s.sale_id) FROM Sale_Product sp JOIN Sale s ON sp.sale_id = s.sale_id JOIN CS ON sp.product_id = CS.product_id) as sales_count,
      (SELECT COALESCE(SUM(sp.quantity * sp.unit_price), 0) FROM Sale_Product sp JOIN Sale s ON sp.sale_id = s.sale_id JOIN CS ON sp.product_id = CS.product_id) as revenue
    FROM CS
  `);
  res.json({ success: true, data: rows[0] });
});

export const getGraphData = asyncHandler(async (req: any, res: Response) => {
  const pool = getDb();
  
  const ownerCondition = req.user ? `WHERE p.owner_id = ${mysql.escape(req.user.id)}` : `WHERE p.owner_id IS NULL`;

  const getComplianceSummaryQueryIsolated = () => {
    return `
      SELECT 
        p.product_id, p.product_name, p.description, p.category, p.price, p.region_id, p.created_at,
        r.region_name as applicable_regions,
        COALESCE(ah.executed_rules, 0) as rule_count,
        COALESCE(ah.failed_rules, 0) as violations_count,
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
        SELECT ah1.product_id, ah1.executed_rules, ah1.failed_rules
        FROM COMPLIANCE_EVALUATION_TRACE ah1
        INNER JOIN (
            SELECT product_id, MAX(start_time) as max_time
            FROM COMPLIANCE_EVALUATION_TRACE
            GROUP BY product_id
        ) ah2 ON ah1.product_id = ah2.product_id AND ah1.start_time = ah2.max_time
      ) ah ON p.product_id = ah.product_id
      ${ownerCondition}
    `;
  }

  const [complianceChart] = await pool.query(`
    WITH CS AS (${getComplianceSummaryQueryIsolated()})
    SELECT compliance_status as status, COUNT(*) as count
    FROM CS
    GROUP BY compliance_status
  `);

  const [categoryChart] = await pool.query(`
    WITH CS AS (${getComplianceSummaryQueryIsolated()})
    SELECT category, compliance_status as status, COUNT(*) as count
    FROM CS
    GROUP BY category, compliance_status
  `);

  const [salesTrend] = await pool.query(`
    WITH CS AS (${getComplianceSummaryQueryIsolated()})
    SELECT * FROM (
      SELECT DATE(s.sale_date) as date, SUM(sp.quantity * sp.unit_price) as revenue
      FROM Sale s
      JOIN Sale_Product sp ON s.sale_id = sp.sale_id
      JOIN CS ON sp.product_id = CS.product_id
      GROUP BY DATE(s.sale_date)
      ORDER BY date DESC
      LIMIT 7
    ) sub
    ORDER BY date ASC
  `);

  res.json({
    success: true,
    data: {
      complianceChart,
      categoryChart,
      salesTrend
    }
  });
});
