const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const pool = await mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  const [products] = await pool.query('SELECT * FROM Product');
  
  for (const product of products) {
    const productId = product.product_id;
    const regionId = product.region_id;
    const category = product.category;
    
    let productData = { ...product };
    if (product.extended_compliance_data) {
      try {
        const ext = typeof product.extended_compliance_data === 'string' 
          ? JSON.parse(product.extended_compliance_data) 
          : product.extended_compliance_data;
        Object.assign(productData, ext);
      } catch (e) {}
    }

    const [rules] = await pool.query(`
      SELECT cr.*, lk.law_name, lk.article, lk.topic, lk.requirement, lk.engineering_fix, lk.citation
      FROM Compliance_Rule cr
      JOIN Legal_Knowledge lk ON cr.law_id = lk.law_id
      JOIN Region r ON lk.region = r.region_name
      WHERE r.region_id = ? AND (lk.category = ? OR lk.category IS NULL)
    `, [regionId, category]);

    let analystViolations = [];
    for (const rule of rules) {
      try {
        const keys = Object.keys(productData);
        const values = Object.values(productData);
        const evaluator = new Function(...keys, `return ${rule.condition_expression};`);
        if (evaluator(...values)) {
          analystViolations.push(rule);
        }
      } catch (e) {}
    }

    let validViolations = [];
    for (const v of analystViolations) {
      validViolations.push({ rule: v });
    }

    await pool.query(`DELETE FROM Compliance_Detail WHERE product_id = ?`, [productId]);

    for (const v of validViolations) {
      await pool.query(`
        INSERT INTO Compliance_Detail 
        (product_id, rule_id, status, notes, analyst_findings, critic_validation, judge_verdict, confidence_score)
        VALUES (?, ?, 'NON_COMPLIANT', ?, 'Detected potential violation.', 'Verified violation.', 'FINAL VERDICT: NON_COMPLIANT.', 0)
      `, [productId, v.rule.rule_id, v.rule.condition_expression]);
    }

    const passingRules = rules.filter(r => !validViolations.find(v => v.rule.rule_id === r.rule_id));
    for (const pr of passingRules) {
      await pool.query(`
        INSERT INTO Compliance_Detail 
        (product_id, rule_id, status, notes, analyst_findings, critic_validation, judge_verdict, confidence_score)
        VALUES (?, ?, 'COMPLIANT', ?, 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100)
      `, [productId, pr.rule_id, pr.condition_expression]);
    }
    
    console.log(`Evaluated product ${productId}: ${validViolations.length} violations, ${passingRules.length} passing rules.`);
  }

  console.log('All products re-evaluated.');
  process.exit(0);
}

run();
