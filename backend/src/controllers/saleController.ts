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

export const getSales = asyncHandler(async (_req: Request, res: Response) => {
  const pool = getDb();
  const [rows] = await pool.query(`
    WITH CS AS (${getComplianceSummaryQuery()})
    SELECT 
        s.sale_id,
        s.total_amount,
        s.sale_date,
        u.username as buyer_name,
        r.region_name as sale_region,
        GROUP_CONCAT(DISTINCT CONCAT(CS.product_name, ' (x', sp.quantity, ')') SEPARATOR ', ') as products_sold,
        GROUP_CONCAT(DISTINCT CS.category SEPARATOR ', ') as categories_sold,
        CASE
          WHEN MAX(CS.severity_level) = 4 THEN 'FAILED'
          WHEN MAX(CS.severity_level) IN (3, 2) THEN 'SUCCESS_WITH_WARNING'
          WHEN SUM(CASE WHEN CS.compliance_status = 'PENDING' THEN 1 ELSE 0 END) > 0 THEN 'UNDER_REVIEW'
          ELSE 'SUCCESS'
        END as sale_status
    FROM Sale s
    JOIN Users u ON s.user_id = u.user_id
    JOIN Region r ON s.region_id = r.region_id
    JOIN Sale_Product sp ON s.sale_id = sp.sale_id
    JOIN CS ON sp.product_id = CS.product_id
    GROUP BY s.sale_id, s.total_amount, s.sale_date, u.username, r.region_name
    ORDER BY s.sale_date DESC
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
        `SELECT cd.status, lk.law_name as regulation_name, c_rule.severity
         FROM Compliance_Detail cd
         JOIN Compliance_Rule c_rule ON cd.rule_id = c_rule.rule_id
         JOIN Legal_Knowledge lk ON c_rule.law_id = lk.law_id
         WHERE cd.product_id = ?`,
        [item.productId]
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
    
    let saleMessage = 'Sale recorded successfully (SUCCESS)';
    if (hasWarning) saleMessage = 'Sale recorded successfully (SUCCESS_WITH_WARNING)';
    else if (isPending) saleMessage = 'Sale recorded successfully (UNDER_REVIEW)';

    res.json({ success: true, data: { saleId, message: saleMessage } });

  } catch (error: any) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});
