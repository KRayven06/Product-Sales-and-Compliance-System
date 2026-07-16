import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';
import { evaluateCompliance } from '../services/complianceService';
import { CaseWorkflowService } from '../services/caseWorkflowService';
import { ComplianceReportService } from '../services/complianceReportService';

function getComplianceSummaryQuery() {
  return `
    SELECT 
      p.product_id, p.product_name, p.description, p.category, p.price, p.region_id, p.created_at,
      r.region_name as applicable_regions,
      COALESCE(ah.executed_rules, 0) as rule_count,
      COALESCE(ah.failed_rules, 0) as violations_count,
      COALESCE(cr.status, 'PENDING') as compliance_status,
      1 as severity_level,
      COALESCE(cr.score, 0) as score
    FROM Product p
    LEFT JOIN Region r ON p.region_id = r.region_id
    LEFT JOIN (
      SELECT cr1.product_id, cr1.status, cr1.score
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

export const getProducts = asyncHandler(async (req: any, res: Response) => {
  const pool = getDb();
  
  const ownerCondition = req.user ? `WHERE p.owner_id = ${mysql.escape(req.user.id)}` : `WHERE p.owner_id IS NULL`;

  const getComplianceSummaryQueryWithIsolation = () => {
    return `
      SELECT 
        p.product_id, 
        ROW_NUMBER() OVER(PARTITION BY IFNULL(p.owner_id, 0) ORDER BY p.created_at, p.product_id) as display_id,
        p.product_name, p.description, p.category, p.price, p.region_id, p.created_at,
        r.region_name as applicable_regions,
        COALESCE(ah.executed_rules, 0) as rule_count,
        COALESCE(ah.failed_rules, 0) as violations_count,
        COALESCE(cr.status, 'PENDING') as compliance_status,
        1 as severity_level,
        COALESCE(cr.score, 0) as score
      FROM Product p
      LEFT JOIN Region r ON p.region_id = r.region_id
      LEFT JOIN (
        SELECT cr1.product_id, cr1.status, cr1.score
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
  };

  const [rows] = await pool.query(`
    WITH CS AS (${getComplianceSummaryQueryWithIsolation()})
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

  // Fetch the authoritative compliance report using the SSOT service
  const report = await ComplianceReportService.getComplianceReport(parseInt(id as string, 10));

  res.json({
    success: true,
    data: {
      product,
      report // The single ComplianceReportDTO object
    }
  });
});

export const createProduct = asyncHandler(async (req: any, res: Response) => {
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
    const ownerId = req.user ? req.user.id : null;

    const [result] = await connection.query<mysql.ResultSetHeader>(
      `INSERT INTO Product 
      (product_name, category, price, region_id, 
       has_expiry_date, has_user_consent, stores_personal_data, has_return_policy,
       uses_ai_decision_making, tracks_user_behavior, shared_with_third_parties,
       collects_location, has_privacy_policy, uses_biometrics, automated_decision_making,
       contains_alcohol, contains_tobacco, extended_compliance_data, owner_id) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        productName, category, price, regionId || null,
        hasExpiryDate ? 1 : 0, hasUserConsent ? 1 : 0, storesPersonalData ? 1 : 0, hasReturnPolicy ? 1 : 0,
        usesAiDecisionMaking ? 1 : 0, tracksUserBehavior ? 1 : 0, sharedWithThirdParties ? 1 : 0,
        collectsLocation ? 1 : 0, hasPrivacyPolicy ? 1 : 0, usesBiometrics ? 1 : 0, automatedDecisionMaking ? 1 : 0,
        containsAlcohol ? 1 : 0, containsTobacco ? 1 : 0, extendedDataJson, ownerId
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

    // Link Uploaded Documents to DB BEFORE evaluating compliance
    const documentIds = extendedComplianceData?.documentIds || [];
    if (documentIds.length > 0) {
      await connection.query(
        `UPDATE Document SET product_id = ? WHERE document_id IN (?)`,
        [productId, documentIds]
      );
    }

    console.log(`[PRODUCT_CONTROLLER] Creating product ${productId}, calling evaluateCompliance...`);
    const { finalStatus, complianceChecks, report, evaluationId } = await evaluateCompliance(connection, productId, regionId ? parseInt(regionId as string) : null, productRow);
    
    // Save Compliance Report
    const [reportResult] = await connection.query<mysql.ResultSetHeader>(
      'INSERT INTO Compliance_Report (product_id, status, score) VALUES (?, ?, ?)',
      [productId, report.status, report.score]
    );
    const reportId = reportResult.insertId;

    // Save Violations and spawn Cases
    for (const v of report.violations) {
      await connection.query(
        'INSERT INTO Violation (report_id, rule_id, reason, missing_evidence) VALUES (?, ?, ?, ?)',
        [reportId, v.ruleId, v.description, v.missingEvidence || null]
      );
      
      try {
        await CaseWorkflowService.createCaseWithConnection(
          connection,
          productId,
          reportId,
          v.regulationVersionId || 0,
          v.ruleId,
          `Violation: ${v.description}`,
          `Failed rule ${v.ruleId} in ${v.regulationName} (${v.regulationVersion}). Clause: ${v.clause}. Missing Evidence: ${v.missingEvidence || 'None'}`,
          v.severity
        );
      } catch (err) {
        console.error(`[PRODUCT_CONTROLLER] Failed to spawn compliance case for rule ${v.ruleId}:`, err);
      }
    }

    // Link report_id and set final timestamps on evaluation trace
    await connection.query(
      'UPDATE COMPLIANCE_EVALUATION_TRACE SET report_id = ?, case_creation_end_time = CURRENT_TIMESTAMP, end_time = CURRENT_TIMESTAMP WHERE evaluation_id = ?',
      [reportId, evaluationId]
    );

    // Save Analysis History
    await connection.query(
      'INSERT INTO Analysis_History (product_id, status, score, rules_evaluated, violations_found) VALUES (?, ?, ?, ?, ?)',
      [productId, report.status, report.score, report.totalRules, report.violationsCount]
    );

    await connection.commit();

      const [cntRows] = await pool.query<mysql.RowDataPacket[]>(
        `SELECT COUNT(*) as count FROM Product WHERE IFNULL(owner_id, 0) = IFNULL(?, 0)`, [ownerId]
      );
      const displayId = cntRows[0].count;

      res.status(201).json({ 
        success: true, 
        data: { 
          productId, 
          displayId,
          complianceScore: report.score,
          complianceStatus: finalStatus,
          evaluatedRules: report.evaluatedRules,
          violations: complianceChecks,
          recommendations: report.violations.map(v => v.recommendedFix),
          missingDocuments: report.violations.filter(v => v.missingEvidence).map(v => v.missingEvidence),
          reportId: reportId,
          message: `Product created successfully. Overall Status: ${finalStatus}`,
          compliance_checks: complianceChecks 
        } 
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

    const [rows] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT p.*,
        (SELECT COUNT(*) FROM Product p2 
         WHERE IFNULL(p2.owner_id, 0) = IFNULL(p.owner_id, 0) 
         AND (p2.created_at < p.created_at OR (p2.created_at = p.created_at AND p2.product_id <= p.product_id))
        ) as display_id
      FROM Product p WHERE p.product_id = ?
    `, [req.params.id]);
    if (rows.length === 0) {
      res.status(404);
      throw new Error('Product not found');
    }
    const productRow = rows[0];

    // Link Uploaded Documents to DB (if new ones were provided) BEFORE evaluating
    const documentIds = extendedComplianceData?.documentIds || [];
    if (documentIds.length > 0) {
      await connection.query(
        `UPDATE Document SET product_id = ? WHERE document_id IN (?)`,
        [id, documentIds]
      );
    }

    console.log(`[PRODUCT_CONTROLLER] Updating product ${id}, calling evaluateCompliance...`);
    const { finalStatus, complianceChecks, confidence_score, report, evaluationId } = await evaluateCompliance(connection, parseInt(id as string, 10), productRow.region_id, productRow);
    
    // Save Compliance Report
    const [reportResult] = await connection.query<mysql.ResultSetHeader>(
      'INSERT INTO Compliance_Report (product_id, status, score) VALUES (?, ?, ?)',
      [id, report.status, report.score]
    );
    const reportId = reportResult.insertId;

    // Save Violations and spawn Cases
    for (const v of report.violations) {
      await connection.query(
        'INSERT INTO Violation (report_id, rule_id, reason, missing_evidence) VALUES (?, ?, ?, ?)',
        [reportId, v.ruleId, v.description, v.missingEvidence || null]
      );
      
      try {
        await CaseWorkflowService.createCaseWithConnection(
          connection,
          parseInt(id as string, 10),
          reportId,
          v.regulationVersionId || 0,
          v.ruleId,
          `Violation: ${v.description}`,
          `Failed rule ${v.ruleId} in ${v.regulationName} (${v.regulationVersion}). Clause: ${v.clause}. Missing Evidence: ${v.missingEvidence || 'None'}`,
          v.severity
        );
      } catch (err) {
        console.error(`[PRODUCT_CONTROLLER] Failed to spawn compliance case for rule ${v.ruleId}:`, err);
      }
    }

    // Link report_id and set final timestamps on evaluation trace
    await connection.query(
      'UPDATE COMPLIANCE_EVALUATION_TRACE SET report_id = ?, case_creation_end_time = CURRENT_TIMESTAMP, end_time = CURRENT_TIMESTAMP WHERE evaluation_id = ?',
      [reportId, evaluationId]
    );

    // Save Analysis History
    await connection.query(
      'INSERT INTO Analysis_History (product_id, status, score, rules_evaluated, violations_found) VALUES (?, ?, ?, ?, ?)',
      [id, report.status, report.score, report.totalRules, report.violationsCount]
    );

    await connection.commit();

    res.json({
      success: true,
      data: {
        productId: parseInt(id as string, 10), 
        complianceScore: report.score,
        complianceStatus: finalStatus,
        evaluatedRules: report.evaluatedRules,
        violations: complianceChecks,
        recommendations: report.violations.map(v => v.recommendedFix),
        missingDocuments: report.violations.filter(v => v.missingEvidence).map(v => v.missingEvidence),
        reportId: reportId,
        message: `Product updated. Compliance re-evaluated. Status: ${finalStatus}`,
        compliance_checks: complianceChecks, 
        confidence_score: report.score
      }
    });
  } catch (error: any) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});
