import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';
import { evaluateCompliance } from '../services/complianceService';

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

export const getProducts = asyncHandler(async (_req: Request, res: Response) => {
  const pool = getDb();
  const [rows] = await pool.query(`
    WITH CS AS (${getComplianceSummaryQuery()})
    SELECT 
        CS.*,
        (SELECT COUNT(*) FROM Sale_Product sp WHERE sp.product_id = CS.product_id) as times_sold
    FROM CS
    ORDER BY CS.created_at DESC
  `);
  res.json({ success: true, data: rows });
});

export const getProductById = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const { id } = req.params;

  const [productRows] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT p.*, r.region_name
     FROM Product p
     LEFT JOIN Region r ON p.region_id = r.region_id
     WHERE p.product_id = ?`, [id]
  );

  if (productRows.length === 0) {
    res.status(404);
    throw new Error('Product not found');
  }

  const product = productRows[0];

  const [complianceRows] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT cd.*, c_rule.description, c_rule.severity, c_rule.condition_expression,
            lk.law_name, lk.article, lk.citation, lk.engineering_fix, lk.requirement
     FROM Compliance_Detail cd
     JOIN Compliance_Rule c_rule ON cd.rule_id = c_rule.rule_id
     JOIN Legal_Knowledge lk ON c_rule.law_id = lk.law_id
     WHERE cd.product_id = ?
     ORDER BY cd.check_date DESC`, [id]
  );

  const violations = complianceRows.filter((c: any) => c.status === 'NON_COMPLIANT');
  const totalChecks = complianceRows.length;
  const avgConfidence = totalChecks > 0
    ? complianceRows.reduce((sum: number, c: any) => sum + (parseFloat(c.confidence_score) || 0), 0) / totalChecks
    : 100;

  let derivedStatus = 'COMPLIANT';
  if (violations.some((v: any) => v.severity === 'CRITICAL')) derivedStatus = 'RESTRICTED';
  else if (violations.length > 0) derivedStatus = 'WARNING';

  res.json({
    success: true,
    data: {
      product,
      compliance: complianceRows,
      summary: {
        status: derivedStatus,
        totalViolations: violations.length,
        totalChecks,
        confidenceScore: Math.round(avgConfidence * 100) / 100
      }
    }
  });
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const connection = await pool.getConnection();
  try {
    const { 
      productName, category, price, regionId,
      hasExpiryDate, hasUserConsent, storesPersonalData, hasReturnPolicy,
      usesAiDecisionMaking, tracksUserBehavior, sharedWithThirdParties,
      collectsLocation, hasPrivacyPolicy, usesBiometrics, automatedDecisionMaking,
      containsAlcohol, containsTobacco, extendedComplianceData
    } = req.body;

    if (!productName || price === undefined || price < 0) {
      res.status(400);
      throw new Error('Invalid product details. Price must be >= 0.');
    }

    await connection.beginTransaction();

    const extendedDataJson = extendedComplianceData ? JSON.stringify(extendedComplianceData) : null;

    const [result] = await connection.query<mysql.ResultSetHeader>(
      `INSERT INTO Product 
      (product_name, category, price, region_id, 
       has_expiry_date, has_user_consent, stores_personal_data, has_return_policy,
       uses_ai_decision_making, tracks_user_behavior, shared_with_third_parties,
       collects_location, has_privacy_policy, uses_biometrics, automated_decision_making,
       contains_alcohol, contains_tobacco, extended_compliance_data) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        productName, category, price, regionId || null,
        hasExpiryDate ? 1 : 0, hasUserConsent ? 1 : 0, storesPersonalData ? 1 : 0, hasReturnPolicy ? 1 : 0,
        usesAiDecisionMaking ? 1 : 0, tracksUserBehavior ? 1 : 0, sharedWithThirdParties ? 1 : 0,
        collectsLocation ? 1 : 0, hasPrivacyPolicy ? 1 : 0, usesBiometrics ? 1 : 0, automatedDecisionMaking ? 1 : 0,
        containsAlcohol ? 1 : 0, containsTobacco ? 1 : 0, extendedDataJson
      ]
    );
    const productId = result.insertId;

    const productRow = {
      category,
      has_expiry_date: hasExpiryDate ? 1 : 0, has_user_consent: hasUserConsent ? 1 : 0, stores_personal_data: storesPersonalData ? 1 : 0,
      has_return_policy: hasReturnPolicy ? 1 : 0, uses_ai_decision_making: usesAiDecisionMaking ? 1 : 0, tracks_user_behavior: tracksUserBehavior ? 1 : 0,
      shared_with_third_parties: sharedWithThirdParties ? 1 : 0, collects_location: collectsLocation ? 1 : 0, has_privacy_policy: hasPrivacyPolicy ? 1 : 0,
      uses_biometrics: usesBiometrics ? 1 : 0, automated_decision_making: automatedDecisionMaking ? 1 : 0, contains_alcohol: containsAlcohol ? 1 : 0,
      contains_tobacco: containsTobacco ? 1 : 0, extended_compliance_data: extendedComplianceData || {}
    };

    const { finalStatus, complianceChecks } = await evaluateCompliance(connection, productId, regionId ? parseInt(regionId as string) : null, productRow);
    await connection.commit();

    res.json({ 
      success: true, 
      data: { productId, status: finalStatus, message: `Product created successfully. Overall Status: ${finalStatus}`, compliance_checks: complianceChecks } 
    });
  } catch (error: any) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    const {
      productName, category, price, hasExpiryDate, hasUserConsent, storesPersonalData, hasReturnPolicy,
      usesAiDecisionMaking, tracksUserBehavior, sharedWithThirdParties, collectsLocation, hasPrivacyPolicy,
      usesBiometrics, automatedDecisionMaking, containsAlcohol, containsTobacco, extendedComplianceData
    } = req.body;

    await connection.beginTransaction();

    const extendedDataJson = extendedComplianceData ? JSON.stringify(extendedComplianceData) : null;

    await connection.query(
      `UPDATE Product SET
        product_name = COALESCE(?, product_name), category = COALESCE(?, category), price = COALESCE(?, price),
        has_expiry_date = ?, has_user_consent = ?, stores_personal_data = ?, has_return_policy = ?,
        uses_ai_decision_making = ?, tracks_user_behavior = ?, shared_with_third_parties = ?, collects_location = ?,
        has_privacy_policy = ?, uses_biometrics = ?, automated_decision_making = ?, contains_alcohol = ?, contains_tobacco = ?,
        extended_compliance_data = COALESCE(?, extended_compliance_data)
      WHERE product_id = ?`,
      [
        productName, category, price, hasExpiryDate ? 1 : 0, hasUserConsent ? 1 : 0, storesPersonalData ? 1 : 0, hasReturnPolicy ? 1 : 0,
        usesAiDecisionMaking ? 1 : 0, tracksUserBehavior ? 1 : 0, sharedWithThirdParties ? 1 : 0, collectsLocation ? 1 : 0,
        hasPrivacyPolicy ? 1 : 0, usesBiometrics ? 1 : 0, automatedDecisionMaking ? 1 : 0, containsAlcohol ? 1 : 0, containsTobacco ? 1 : 0,
        extendedDataJson, id
      ]
    );

    const [updated] = await connection.query<mysql.RowDataPacket[]>(`SELECT * FROM Product WHERE product_id = ?`, [id]);
    if (updated.length === 0) {
      res.status(404);
      throw new Error('Product not found');
    }
    const productRow = updated[0];

    const { finalStatus, complianceChecks, confidence_score } = await evaluateCompliance(connection, parseInt(id), productRow.region_id, productRow);
    await connection.commit();

    res.json({
      success: true,
      data: {
        productId: parseInt(id), status: finalStatus, message: `Product updated. Compliance re-evaluated. Status: ${finalStatus}`,
        compliance_checks: complianceChecks, confidence_score
      }
    });
  } catch (error: any) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});
