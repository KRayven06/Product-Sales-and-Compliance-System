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
      COALESCE((
        SELECT MAX(CASE 
            WHEN rk.severity = 'CRITICAL' THEN 4
            WHEN rk.severity = 'HIGH' THEN 3
            WHEN rk.severity = 'MEDIUM' THEN 2
            ELSE 1 END)
        FROM Violation v 
        JOIN RKMS_Rule rk ON v.rule_id = rk.rule_id
        JOIN Compliance_Report rpt ON v.report_id = rpt.report_id
        WHERE rpt.product_id = p.product_id 
          AND rpt.report_id = (SELECT MAX(report_id) FROM Compliance_Report WHERE product_id = p.product_id)
      ), 1) as severity_level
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

export const getSales = asyncHandler(async (req: any, res: Response) => {
  const pool = getDb();
  // Guest sees all seeded sales (handled by CS filtering products by owner_id IS NULL)
  const ownerCondition = req.user ? `WHERE s.user_id = ${mysql.escape(req.user.id)}` : ``;

  const [rows] = await pool.query(`
    WITH CS AS (${getComplianceSummaryQuery()})
    SELECT 
        s.sale_id,
        (sp.quantity * sp.unit_price) as total_amount,
        s.sale_date,
        u.username as buyer_name,
        r.region_name as sale_region,
        CS.product_name as product_name,
        CS.category as category,
        CS.compliance_status,
        CS.severity_level,
        CASE
          WHEN CS.severity_level = 4 THEN 'FAILED'
          WHEN CS.severity_level IN (3, 2) THEN 'SUCCESS_WITH_WARNING'
          WHEN CS.compliance_status = 'PENDING' THEN 'UNDER_REVIEW'
          ELSE 'SUCCESS'
        END as sale_status
    FROM Sale s
    JOIN Users u ON s.user_id = u.user_id
    JOIN Region r ON s.region_id = r.region_id
    JOIN Sale_Product sp ON s.sale_id = sp.sale_id
    JOIN CS ON sp.product_id = CS.product_id
    ${ownerCondition}
    ORDER BY s.sale_date DESC, s.sale_id DESC
  `);
  res.json({ success: true, data: rows });
});

export const createSale = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const connection = await pool.getConnection();
  
  try {
    const { userId, regionId, totalAmount, items } = req.body;

    if (!userId || !regionId || !totalAmount || totalAmount <= 0 || !items || !Array.isArray(items) || items.length === 0) {
      res.status(400);
      throw new Error('Invalid sale data provided.');
    }

    let hasWarning = false;
    let isPending = false;

    for (const item of items) {
      const [issues] = await pool.query<mysql.RowDataPacket[]>(
        `SELECT 'NON_COMPLIANT' as status, reg.name as regulation_name, rk.severity
         FROM Violation v
         JOIN RKMS_Rule rk ON v.rule_id = rk.rule_id
         JOIN RKMS_Requirement req ON rk.req_id = req.req_id
         JOIN RKMS_Clause c ON req.clause_id = c.clause_id
         JOIN RKMS_Section s ON c.section_id = s.section_id
         JOIN RKMS_Regulation_Version rv ON s.version_id = rv.version_id
         JOIN RKMS_Regulation reg ON rv.regulation_id = reg.regulation_id
         JOIN Compliance_Report cr ON v.report_id = cr.report_id
         WHERE cr.product_id = ? AND cr.report_id = (SELECT MAX(report_id) FROM Compliance_Report WHERE product_id = ?)`,
        [item.productId, item.productId]
      );
      
      const critical = issues.filter((i: any) => i.status === 'NON_COMPLIANT' && i.severity === 'CRITICAL');
      if (critical.length > 0) {
        const ruleNames = critical.map((i: any) => i.regulation_name).join(', ');
        res.status(403);
        throw new Error(`Sale blocked: Product violates regulatory requirements. Failed rule(s): ${ruleNames}`);
      }

      const warnings = issues.filter((i: any) => i.status === 'NON_COMPLIANT' && (i.severity === 'HIGH' || i.severity === 'MEDIUM'));
      if (warnings.length > 0) hasWarning = true;
      if (issues.length === 0) isPending = true;
    }

    await connection.beginTransaction();

    const [saleResult] = await connection.query<mysql.ResultSetHeader>(
      'INSERT INTO Sale (user_id, total_amount, region_id) VALUES (?, ?, ?)',
      [userId, totalAmount, regionId]
    );
    const saleId = saleResult.insertId;

    for (const item of items) {
      if (item.quantity <= 0 || item.unitPrice < 0) {
        throw new Error('Quantity must be > 0 and unit price >= 0');
      }
      await connection.query(
        'INSERT INTO Sale_Product (sale_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [saleId, item.productId, item.quantity, item.unitPrice]
      );
    }

    await connection.commit();
    
    const [cntRows] = await connection.query<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) as count FROM Sale WHERE IFNULL(user_id, 0) = IFNULL(?, 0)`, [userId]
    );
    const displayId = cntRows[0].count;

    let saleMessage = 'Sale recorded successfully (SUCCESS)';
    if (hasWarning) saleMessage = 'Sale recorded successfully (SUCCESS_WITH_WARNING)';
    else if (isPending) saleMessage = 'Sale recorded successfully (UNDER_REVIEW)';

    res.json({ success: true, data: { saleId, displayId, message: saleMessage } });

  } catch (error: any) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});
