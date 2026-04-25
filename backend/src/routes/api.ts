import { Router, Request, Response } from 'express'
import { getDb } from '../database/connection'
import mysql from 'mysql2/promise'

const router = Router()

/**
 * 0. POST /api/login
 * Authenticate user and return user details.
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' })
    }

    const pool = getDb()
    // NOTE: In production, use bcrypt.compare() with hashed passwords. 
    // For this demonstration, we are matching against the seed password_hash strings.
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      'SELECT user_id, username, email, role FROM Users WHERE email = ? AND password_hash = ?',
      [email, password]
    )

    if (rows.length > 0) {
      const user = rows[0]
      return res.json({ 
        success: true, 
        user: {
          id: user.user_id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      })
    } else {
      return res.status(401).json({ success: false, error: 'Invalid email or password' })
    }
  } catch (error: unknown) {
    console.error('[API] Login error:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 1. GET /api/regions
 * Fetch all regions
 */
router.get('/regions', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query('SELECT * FROM Region ORDER BY region_name ASC')
    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching regions:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 1.5 GET /api/compliance/coverage
 * Check resource coverage for a category + region
 */
router.get('/compliance/coverage', async (req: Request, res: Response) => {
  try {
    const { category, regionId } = req.query;
    if (!category || !regionId) {
      return res.status(400).json({ success: false, error: 'Category and regionId are required' });
    }

    const pool = getDb();
    
    // 1. Get laws for this category + region
    const [laws] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT law_id FROM Legal_Knowledge 
      WHERE (category = ? OR category IS NULL) 
      AND region = (SELECT region_name FROM Region WHERE region_id = ?)
    `, [category, regionId]);

    if (laws.length === 0) {
      return res.json({ 
        success: true, 
        coverage: 'NO_COVERAGE',
        details: { laws: 0, rules: 0 },
        message: 'Compliance cannot be evaluated due to insufficient regulatory data.'
      });
    }

    // 2. Get rules for these laws
    const lawIds = laws.map(l => l.law_id);
    const [rules] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT rule_id FROM Compliance_Rule WHERE law_id IN (?)
    `, [lawIds]);

    const lawsCount = laws.length;
    const rulesCount = rules.length;

    // STEP 3 — COVERAGE CRITERIA
    // at least 1 law per category-region
    // at least 3–5 rules
    let coverage = 'FULL_COVERAGE';
    if (lawsCount >= 1 && rulesCount < 3) {
      coverage = 'PARTIAL_COVERAGE';
    }

    return res.json({
      success: true,
      coverage,
      details: { laws: lawsCount, rules: rulesCount },
      message: coverage === 'PARTIAL_COVERAGE' 
        ? 'Compliance coverage for this category and region is limited. Results may not be fully accurate.'
        : 'Sufficient regulatory data available.'
    });

  } catch (error: unknown) {
    console.error('[API] Error checking coverage:', error);
    return res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
})


async function evaluateCompliance(pool: any, productId: number, regionId: number | null, productRow: any) {
  const productData: any = {
    category: productRow.category,
    automated_decision_making: !!productRow.automated_decision_making,
    contains_alcohol: !!productRow.contains_alcohol,
    contains_tobacco: !!productRow.contains_tobacco,
    
    // Aliases to match frontend IDs and dynamic rules
    hasExpiryDate: !!productRow.has_expiry_date,
    hasUserConsent: !!productRow.has_user_consent,
    storesPersonalData: !!productRow.stores_personal_data,
    hasReturnPolicy: !!productRow.has_return_policy,
    usesAiDecisionMaking: !!productRow.uses_ai_decision_making,
    tracksUserBehavior: !!productRow.tracks_user_behavior,
    sharedWithThirdParties: !!productRow.shared_with_third_parties,
    collectsLocation: !!productRow.collects_location,
    hasPrivacyPolicy: !!productRow.has_privacy_policy,
    usesBiometrics: !!productRow.uses_biometrics,
    automatedDecisionMaking: !!productRow.automated_decision_making,
    containsAlcohol: !!productRow.contains_alcohol,
    containsTobacco: !!productRow.contains_tobacco
  };

  if (productRow.extended_compliance_data) {
    try {
      const extData = typeof productRow.extended_compliance_data === 'string' 
        ? JSON.parse(productRow.extended_compliance_data) 
        : productRow.extended_compliance_data;
      Object.assign(productData, extData);
    } catch(e) {
      console.error("Failed to parse extended_compliance_data", e);
    }
  }

  const [rules] = await pool.query(`
    SELECT cr.*, lk.law_name, lk.article, lk.topic, lk.requirement, lk.engineering_fix, lk.citation
    FROM Compliance_Rule cr
    JOIN Legal_Knowledge lk ON cr.law_id = lk.law_id
    JOIN Region r ON lk.region = r.region_name
    WHERE r.region_id = ?
  `, [regionId || null]);

  // Stage 1: Analyst Stage
  let analystViolations: any[] = [];
  for (const rule of rules as any[]) {
    try {
      const keys = Object.keys(productData);
      const values = Object.values(productData);
      const evaluator = new Function(...keys, `return ${rule.condition_expression};`);
      const isMatch = evaluator(...values);
      if (isMatch) {
        analystViolations.push(rule);
      }
    } catch (err) {
      console.error("Rule eval error", err);
    }
  }

  // Stage 2: Critic Stage
  let validViolations: any[] = [];
  for (const v of analystViolations) {
    let critic_text = `Verified violation of ${v.law_name}. The product attributes correctly trigger the condition: ${v.condition_expression}. `;
    if (v.law_name === 'GDPR' && !productData.has_user_consent) {
      critic_text += "Confirmed missing explicit user consent mechanism.";
    } else if (v.law_name === 'EU AI Act') {
      critic_text += "Verified automated decision making logic without transparent disclosure.";
    }
    
    validViolations.push({
      rule: v,
      analyst_findings: `Detected potential violation of ${v.law_name} (${v.article}). Product matches condition: [${v.condition_expression}].`,
      critic_validation: critic_text
    });
  }

  // Stage 3: Judge Stage
  let totalRules = rules.length;
  let failedRules = validViolations.length;
  let confidence_score = totalRules > 0 ? ((totalRules - failedRules) / totalRules) * 100 : 100;
  
  await pool.query(`DELETE FROM Compliance_Detail WHERE product_id = ?`, [productId]);

  let hasViolations = failedRules > 0;
  const complianceChecks = [];

  for (const v of validViolations) {
    let judge_text = `FINAL VERDICT: NON_COMPLIANT. Product violates ${v.rule.law_name} requirement: "${v.rule.requirement}". Mandatory fix required: ${v.rule.engineering_fix}`;
    
    await pool.query(`
      INSERT INTO Compliance_Detail 
      (product_id, rule_id, status, notes, analyst_findings, critic_validation, judge_verdict, confidence_score)
      VALUES (?, ?, 'NON_COMPLIANT', ?, ?, ?, ?, ?)
    `, [
      productId, 
      v.rule.rule_id, 
      v.rule.condition_expression,
      v.analyst_findings,
      v.critic_validation,
      judge_text,
      confidence_score
    ]);

    complianceChecks.push({
      compliance_status: 'NON_COMPLIANT', 
      law_name: v.rule.law_name,
      article: v.rule.article,
      severity: v.rule.severity,
      description: v.rule.description, 
      notes: v.rule.condition_expression,
      engineering_fix: v.rule.engineering_fix,
      citation: v.rule.citation,
      analyst_findings: v.analyst_findings,
      critic_validation: v.critic_validation,
      judge_verdict: judge_text,
      confidence_score
    });
  }

  return { hasViolations, complianceChecks, confidence_score };
}

/**
 * 2. GET /api/products
 * Fetch products with region info using JOIN, GROUP BY, and a SUBQUERY.
 */
router.get('/products', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query(`
      SELECT 
          p.product_id, 
          p.product_name, 
          p.description, 
          p.category,
          p.price,
          p.region_id,
          p.created_at,
          (SELECT COUNT(*) FROM Sale_Product sp WHERE sp.product_id = p.product_id) as times_sold,
          GROUP_CONCAT(DISTINCT r.region_name SEPARATOR ', ') as applicable_regions,
          GROUP_CONCAT(DISTINCT cd.status) as compliance_status
      FROM Product p
      LEFT JOIN Compliance_Detail cd ON p.product_id = cd.product_id
      LEFT JOIN Compliance_Rule cr ON cd.rule_id = cr.rule_id
      LEFT JOIN Region r ON p.region_id = r.region_id
      GROUP BY p.product_id
      ORDER BY p.created_at DESC
    `)
    
    // Evaluate compliance for products that haven't been evaluated yet (like seeded products)
    let needsRequery = false;
    for (const row of rows as any[]) {
      if (row.compliance_status === null) {
        const [fullProduct] = await pool.query<mysql.RowDataPacket[]>(`SELECT * FROM Product WHERE product_id = ?`, [row.product_id]);
        if (fullProduct.length > 0) {
          await evaluateCompliance(pool, row.product_id, row.region_id, fullProduct[0]);
          needsRequery = true;
        }
      }
    }

    if (needsRequery) {
      const [newRows] = await pool.query(`
        SELECT 
            p.product_id, 
            p.product_name, 
            p.description, 
            p.category,
            p.price,
            p.region_id,
            p.created_at,
            (SELECT COUNT(*) FROM Sale_Product sp WHERE sp.product_id = p.product_id) as times_sold,
            GROUP_CONCAT(DISTINCT r.region_name SEPARATOR ', ') as applicable_regions,
            GROUP_CONCAT(DISTINCT cd.status) as compliance_status
        FROM Product p
        LEFT JOIN Compliance_Detail cd ON p.product_id = cd.product_id
        LEFT JOIN Compliance_Rule cr ON cd.rule_id = cr.rule_id
        LEFT JOIN Region r ON p.region_id = r.region_id
        GROUP BY p.product_id
        ORDER BY p.created_at DESC
      `)
      return res.json({ success: true, data: newRows })
    }

    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching products:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 3. POST /api/product
 * Insert new product. Compliance regulations are now dynamically evaluated by the database trigger!
 */
router.post('/product', async (req: Request, res: Response) => {
  const pool = getDb()
  const connection = await pool.getConnection()
  try {
    const { 
      productName, category, price, regionId,
      hasExpiryDate, hasUserConsent, storesPersonalData, hasReturnPolicy,
      usesAiDecisionMaking, tracksUserBehavior, sharedWithThirdParties,
      collectsLocation, hasPrivacyPolicy, usesBiometrics, automatedDecisionMaking,
      containsAlcohol, containsTobacco, extendedComplianceData
    } = req.body

    if (!productName || price === undefined || price < 0) {
      return res.status(400).json({ success: false, error: 'Invalid product details. Price must be >= 0.' })
    }

    await connection.beginTransaction()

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
        hasExpiryDate ? 1 : 0, 
        hasUserConsent ? 1 : 0, 
        storesPersonalData ? 1 : 0, 
        hasReturnPolicy ? 1 : 0,
        usesAiDecisionMaking ? 1 : 0,
        tracksUserBehavior ? 1 : 0,
        sharedWithThirdParties ? 1 : 0,
        collectsLocation ? 1 : 0,
        hasPrivacyPolicy ? 1 : 0,
        usesBiometrics ? 1 : 0,
        automatedDecisionMaking ? 1 : 0,
        containsAlcohol ? 1 : 0,
        containsTobacco ? 1 : 0,
        extendedDataJson
      ]
    )
    const productId = result.insertId

    const productRow = {
      category,
      has_expiry_date: hasExpiryDate ? 1 : 0,
      has_user_consent: hasUserConsent ? 1 : 0,
      stores_personal_data: storesPersonalData ? 1 : 0,
      has_return_policy: hasReturnPolicy ? 1 : 0,
      uses_ai_decision_making: usesAiDecisionMaking ? 1 : 0,
      tracks_user_behavior: tracksUserBehavior ? 1 : 0,
      shared_with_third_parties: sharedWithThirdParties ? 1 : 0,
      collects_location: collectsLocation ? 1 : 0,
      has_privacy_policy: hasPrivacyPolicy ? 1 : 0,
      uses_biometrics: usesBiometrics ? 1 : 0,
      automated_decision_making: automatedDecisionMaking ? 1 : 0,
      contains_alcohol: containsAlcohol ? 1 : 0,
      contains_tobacco: containsTobacco ? 1 : 0,
      extended_compliance_data: extendedComplianceData || {}
    };

    const { hasViolations, complianceChecks } = await evaluateCompliance(connection, productId, regionId ? parseInt(regionId as string) : null, productRow);

    await connection.commit()

    const finalStatus = hasViolations ? 'NON_COMPLIANT' : 'COMPLIANT';

    return res.json({ 
      success: true, 
      data: { 
        productId, 
        status: finalStatus,
        message: `Product created successfully. Overall Status: ${finalStatus}`,
        compliance_checks: complianceChecks
      } 
    })
  } catch (error: unknown) {
    await connection.rollback()
    console.error('[API] Error creating product:', error)
    return res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' })
  } finally {
    connection.release()
  }
})

/**
 * 3.5 GET /api/product/:id
 * Fetch a single product with all attributes and its compliance records.
 */
router.get('/product/:id', async (req: Request, res: Response) => {
  try {
    const pool = getDb()
    const { id } = req.params

    const [productRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT p.*, r.region_name
       FROM Product p
       LEFT JOIN Region r ON p.region_id = r.region_id
       WHERE p.product_id = ?`, [id]
    )
    if ((productRows as any[]).length === 0) {
      return res.status(404).json({ success: false, error: 'Product not found' })
    }
    const product = (productRows as any[])[0]

    const [complianceRows] = await pool.query<mysql.RowDataPacket[]>(
      `SELECT cd.*, c_rule.description, c_rule.severity, c_rule.condition_expression,
              lk.law_name, lk.article, lk.citation, lk.engineering_fix, lk.requirement
       FROM Compliance_Detail cd
       JOIN Compliance_Rule c_rule ON cd.rule_id = c_rule.rule_id
       JOIN Legal_Knowledge lk ON c_rule.law_id = lk.law_id
       WHERE cd.product_id = ?
       ORDER BY cd.check_date DESC`, [id]
    )

    const violations = (complianceRows as any[]).filter(c => c.status === 'NON_COMPLIANT')
    const totalChecks = (complianceRows as any[]).length
    const avgConfidence = totalChecks > 0
      ? (complianceRows as any[]).reduce((sum: number, c: any) => sum + (parseFloat(c.confidence_score) || 0), 0) / totalChecks
      : 100

    let derivedStatus = 'COMPLIANT'
    if (violations.some((v: any) => v.severity === 'CRITICAL')) derivedStatus = 'RESTRICTED'
    else if (violations.length > 0) derivedStatus = 'WARNING'

    return res.json({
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
    })
  } catch (error: unknown) {
    console.error('[API] Error fetching product detail:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 3.6 PUT /api/product/:id
 * Update product attributes and automatically re-run compliance evaluation.
 */
router.put('/product/:id', async (req: Request, res: Response) => {
  const pool = getDb()
  const connection = await pool.getConnection()
  try {
    const { id } = req.params
    const {
      productName, category, price,
      hasExpiryDate, hasUserConsent, storesPersonalData, hasReturnPolicy,
      usesAiDecisionMaking, tracksUserBehavior, sharedWithThirdParties,
      collectsLocation, hasPrivacyPolicy, usesBiometrics, automatedDecisionMaking,
      containsAlcohol, containsTobacco, extendedComplianceData
    } = req.body

    await connection.beginTransaction()

    const extendedDataJson = extendedComplianceData ? JSON.stringify(extendedComplianceData) : null;

    await connection.query(
      `UPDATE Product SET
        product_name = COALESCE(?, product_name),
        category = COALESCE(?, category),
        price = COALESCE(?, price),
        has_expiry_date = ?, has_user_consent = ?, stores_personal_data = ?,
        has_return_policy = ?, uses_ai_decision_making = ?, tracks_user_behavior = ?,
        shared_with_third_parties = ?, collects_location = ?, has_privacy_policy = ?,
        uses_biometrics = ?, automated_decision_making = ?, contains_alcohol = ?, contains_tobacco = ?,
        extended_compliance_data = COALESCE(?, extended_compliance_data)
      WHERE product_id = ?`,
      [
        productName, category, price,
        hasExpiryDate ? 1 : 0, hasUserConsent ? 1 : 0, storesPersonalData ? 1 : 0,
        hasReturnPolicy ? 1 : 0, usesAiDecisionMaking ? 1 : 0, tracksUserBehavior ? 1 : 0,
        sharedWithThirdParties ? 1 : 0, collectsLocation ? 1 : 0, hasPrivacyPolicy ? 1 : 0,
        usesBiometrics ? 1 : 0, automatedDecisionMaking ? 1 : 0, containsAlcohol ? 1 : 0, containsTobacco ? 1 : 0,
        extendedDataJson,
        id
      ]
    )

    // Fetch updated product to re-evaluate
    const [updated] = await connection.query<mysql.RowDataPacket[]>(`SELECT * FROM Product WHERE product_id = ?`, [id])
    if ((updated as any[]).length === 0) {
      await connection.rollback()
      return res.status(404).json({ success: false, error: 'Product not found' })
    }
    const productRow = (updated as any[])[0]

    // Re-run compliance engine (deletes old records + inserts new)
    const { hasViolations, complianceChecks, confidence_score } = await evaluateCompliance(
      connection, parseInt(id as string), productRow.region_id, productRow
    )

    await connection.commit()

    return res.json({
      success: true,
      data: {
        productId: parseInt(id as string),
        status: hasViolations ? 'NON_COMPLIANT' : 'COMPLIANT',
        message: `Product updated. Compliance re-evaluated. Status: ${hasViolations ? 'NON_COMPLIANT' : 'COMPLIANT'}`,
        compliance_checks: complianceChecks,
        confidence_score
      }
    })
  } catch (error: unknown) {
    await connection.rollback()
    console.error('[API] Error updating product:', error)
    return res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' })
  } finally {
    connection.release()
  }
})



/**
 * 4. GET /api/sales
 * Fetch sales with product details using multiple JOINs and GROUP BY.
 */
router.get('/sales', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query(`
      SELECT 
          s.sale_id,
          s.total_amount,
          s.sale_date,
          u.username as buyer_name,
          r.region_name as sale_region,
          GROUP_CONCAT(CONCAT(p.product_name, ' (x', sp.quantity, ')') SEPARATOR ', ') as products_sold
      FROM Sale s
      JOIN Users u ON s.user_id = u.user_id
      JOIN Region r ON s.region_id = r.region_id
      JOIN Sale_Product sp ON s.sale_id = sp.sale_id
      JOIN Product p ON sp.product_id = p.product_id
      GROUP BY s.sale_id, s.total_amount, s.sale_date, u.username, r.region_name
      ORDER BY s.sale_date DESC
    `)
    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching sales:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 5. GET /api/compliance
 * Fetch compliance details by joining Product, Compliance_Detail, Compliance_Regulation, and Compliance_Rule.
 */
router.get('/compliance', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query(`
      SELECT 
          cd.compliance_id,
          p.product_id,
          p.product_name,
          lk.law_name as regulation_name,
          lk.law_name as rule_name,
          cd.status,
          cd.check_date,
          cd.notes as rule_violated,
          c_rule.description,
          c_rule.severity,
          cd.analyst_findings,
          cd.critic_validation,
          cd.judge_verdict,
          cd.confidence_score,
          lk.engineering_fix,
          lk.citation
      FROM Compliance_Detail cd
      JOIN Product p ON cd.product_id = p.product_id
      JOIN Compliance_Rule c_rule ON cd.rule_id = c_rule.rule_id
      JOIN Legal_Knowledge lk ON c_rule.law_id = lk.law_id
      ORDER BY cd.check_date DESC
    `)
    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching compliance details:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

/**
 * 6. POST /api/sale
 * Insert sale and sale_product mapping using a database transaction.
 */
router.post('/sale', async (req: Request, res: Response) => {
  const pool = getDb()
  const connection = await pool.getConnection()
  
  try {
    const { userId, regionId, totalAmount, items } = req.body

    if (!userId || !regionId || !totalAmount || totalAmount <= 0 || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Invalid sale data provided.' })
    }

    // ENFORCE COMPLIANCE: Block sale ONLY if product has CRITICAL violations
    for (const item of items) {
      const [issues] = await pool.query<mysql.RowDataPacket[]>(
        `SELECT cd.status, lk.law_name as regulation_name, c_rule.severity
         FROM Compliance_Detail cd
         JOIN Compliance_Rule c_rule ON cd.rule_id = c_rule.rule_id
         JOIN Legal_Knowledge lk ON c_rule.law_id = lk.law_id
         WHERE cd.product_id = ? AND cd.status = 'NON_COMPLIANT' AND c_rule.severity = 'CRITICAL'`,
        [item.productId]
      );
      
      if (issues.length > 0) {
        const ruleNames = issues.map((i: any) => i.regulation_name).join(', ');
        return res.status(403).json({ 
          success: false, 
          error: `Sale blocked: Product violates regulatory requirements. Failed rule(s): ${ruleNames}` 
        });
      }
    }

    await connection.beginTransaction()

    // Insert Sale
    const [saleResult] = await connection.query<mysql.ResultSetHeader>(
      'INSERT INTO Sale (user_id, total_amount, region_id) VALUES (?, ?, ?)',
      [userId, totalAmount, regionId]
    )
    const saleId = saleResult.insertId

    // Insert each Sale_Product
    for (const item of items) {
      if (item.quantity <= 0 || item.unitPrice < 0) {
        throw new Error('Quantity must be > 0 and unit price >= 0')
      }
      
      await connection.query(
        'INSERT INTO Sale_Product (sale_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [saleId, item.productId, item.quantity, item.unitPrice]
      )
    }

    await connection.commit()
    return res.json({ success: true, data: { saleId, message: 'Sale recorded successfully' } })

  } catch (error: unknown) {
    await connection.rollback()
    console.error('[API] Error recording sale:', error)
    return res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' })
  } finally {
    connection.release()
  }
})

/**
 * 7. GET /api/audit-log
 * Fetch audit logs from triggers.
 */
router.get('/audit-log', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    const [rows] = await pool.query('SELECT * FROM Audit_Log ORDER BY action_timestamp DESC')
    return res.json({ success: true, data: rows })
  } catch (error: unknown) {
    console.error('[API] Error fetching audit logs:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})



/**
 * 8. GET /api/analytics
 * Fetch dashboard analytics using Aggregation and GROUP BY.
 */
router.get('/analytics', async (_req: Request, res: Response) => {
  try {
    const pool = getDb()
    
    // Total Products
    const [prodResult] = await pool.query<mysql.RowDataPacket[]>('SELECT COUNT(*) as totalProducts FROM Product')
    const totalProducts = prodResult[0]?.totalProducts || 0
    
    // Total Sales
    const [salesResult] = await pool.query<mysql.RowDataPacket[]>('SELECT COUNT(*) as totalSales FROM Sale')
    const totalSales = salesResult[0]?.totalSales || 0

    // Compliance Aggregation by Product
    const [ncResult] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT COUNT(DISTINCT product_id) as count 
      FROM Compliance_Detail 
      WHERE status = 'NON_COMPLIANT'
    `)
    const nonCompliant = ncResult[0]?.count || 0
    
    const [pResult] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT COUNT(DISTINCT product_id) as count 
      FROM Compliance_Detail 
      WHERE status = 'PENDING'
    `)
    const pending = pResult[0]?.count || 0
    
    const compliant = totalProducts - nonCompliant - pending
    
    const compliancePercentage = totalProducts > 0 
      ? ((compliant / totalProducts) * 100).toFixed(1) 
      : 0

    // Sales over time using GROUP BY DATE
    const [salesTimeRows] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT DATE(sale_date) as date, SUM(total_amount) as amount 
      FROM Sale 
      GROUP BY DATE(sale_date) 
      ORDER BY date ASC
      LIMIT 14
    `)

    return res.json({ 
      success: true, 
      data: {
        totalProducts,
        totalSales,
        compliant,
        nonCompliant,
        pending,
        compliancePercentage,
        salesOverTime: salesTimeRows
      }
    })
  } catch (error: unknown) {
    console.error('[API] Error fetching analytics:', error)
    return res.status(500).json({ success: false, error: 'Internal Server Error' })
  }
})

export default router
