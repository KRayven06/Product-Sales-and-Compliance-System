import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';

export async function generateEnterpriseSeed() {
  const pool = getDb();
  console.log('Generating Enterprise Dataset...');

  // 1. Fetch RKMS Reference Data to ensure mathematical and referential integrity
  const [domainsRows] = await pool.query<mysql.RowDataPacket[]>('SELECT * FROM RKMS_Domain');
  
  const [regulationsRows] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT reg.regulation_id, reg.name, reg.domain_id, reg.region_id, rv.version_id, rv.version_string, rv.status 
    FROM RKMS_Regulation reg
    JOIN RKMS_Regulation_Version rv ON reg.regulation_id = rv.regulation_id
    WHERE rv.status = 'ACTIVE'
  `);
  
  const [rulesRows] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT r.rule_id, r.rule_name, r.severity, r.recommendation, req.req_id, req.description as req_desc, c.clause_number, s.section_id, rv.version_id, reg.regulation_id
    FROM RKMS_Rule r
    JOIN RKMS_Requirement req ON r.req_id = req.req_id
    JOIN RKMS_Clause c ON req.clause_id = c.clause_id
    JOIN RKMS_Section s ON c.section_id = s.section_id
    JOIN RKMS_Regulation_Version rv ON s.version_id = rv.version_id
    JOIN RKMS_Regulation reg ON rv.regulation_id = reg.regulation_id
  `);

  const [ruleEvidenceRows] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT re.rule_id, re.type_id, dt.name as doc_type_name
    FROM RKMS_Rule_Evidence re
    JOIN DOCUMENT_TYPE dt ON re.type_id = dt.type_id
  `);

  // Arrays for random generation
  const companies = [
    'TechNova Solutions', 'MediCare Devices', 'FreshHarvest Foods', 
    'PaySphere', 'HealthBridge', 'CloudCore Analytics', 'FinEdge Group', 
    'SecureData Inc', 'EcoLogistics', 'BioSynth', 'Global Trade Net',
    'AgriGrow Systems', 'Quantum Cyber', 'MedEquip Pro', 'RetailSync',
    'EduTech Platforms', 'AeroDynamics Software', 'BlueOcean SaaS', 
    'NextGen Payments', 'VitaHealth Solutions', 'CodeCraft Labs', 
    'DataVault Enterprise', 'SmartGrid Utilities', 'AutoDrive Tech'
  ];

  const softwareDesc = ['Cloud-native platform designed for mid-sized enterprises.', 'B2B SaaS solution with advanced analytics.', 'Enterprise workflow management system.', 'High-performance data warehouse connector.'];
  const healthDesc = ['FDA 510(k) cleared Class II medical device.', 'HIPAA-compliant telehealth platform.', 'Surgical navigation software with CE marking.', 'Diagnostic imaging system utilizing deep learning.'];
  const fintechDesc = ['PSD2 compliant payment gateway.', 'Blockchain-based ledger for institutional cross-border settlements.', 'Retail banking mobile application with KYC integration.', 'Automated wealth management platform.'];
  const foodDesc = ['Supply chain tracking system for perishable goods.', 'Automated temperature monitoring solution.', 'Agricultural yield prediction software.', 'Quality control management system.'];

  const versions = ['1.0', '1.1', '1.2', '2.0', '2.1', '3.4', '2025.1', '2026-Q1', '2024-R2', 'Beta', '4.0'];

  const pickRandom = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const pickWeighted = <T>(arr: T[], weights: number[]): T => {
    const total = weights.reduce((acc, w) => acc + w, 0);
    let r = Math.random() * total;
    for (let i = 0; i < arr.length; i++) {
      if (r < weights[i]) return arr[i];
      r -= weights[i];
    }
    return arr[0];
  };

  const randomDate = (start: Date, end: Date) => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - (120 * 24 * 60 * 60 * 1000)); // 4 months ago

  // Generate Users
  console.log('Generating Users...');
  const bcrypt = require('bcryptjs');
  const salt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash('admin123', salt);
  const userHash = await bcrypt.hash('user123', salt);

  await pool.query("INSERT INTO Users (user_id, username, email, password_hash, role) VALUES (1, 'admin', 'admin@aegiscompliance.com', ?, 'Admin')", [adminHash]);
  for (let i = 2; i <= 15; i++) {
    await pool.query("INSERT INTO Users (user_id, username, email, password_hash, role) VALUES (?, ?, ?, ?, 'User')", [i, `user${i}`, `user${i}@example.com`, userHash]);
  }

  // Generate Products
  console.log('Generating Products & Sales...');
  let productCount = 0;
  const domainDist = [
    { cat: 'Software', count: 28, descs: softwareDesc },
    { cat: 'Healthcare', count: 22, descs: healthDesc },
    { cat: 'Food', count: 18, descs: foodDesc },
    { cat: 'FinTech', count: 17, descs: fintechDesc }
  ];

  const regionWeights = [20, 35, 15, 15]; // index+1 = region_id (1=Global, 2=India, 3=USA, 4=Europe)
  const generatedProducts = [];
  
  for (const d of domainDist) {
    const domainObj = domainsRows.find((dom: any) => dom.name === d.cat);
    const domainId = domainObj ? domainObj.domain_id : 1;

    for (let i = 0; i < d.count; i++) {
      productCount++;
      const company = pickRandom(companies);
      const version = pickRandom(versions);
      const desc = pickRandom(d.descs);
      const regionId = pickWeighted([1, 2, 3, 4], regionWeights);
      const pName = `${company} ${d.cat} ${version}`;
      const price = Math.round(Math.random() * 5000 + 50);
      const releaseDate = randomDate(startDate, endDate);

      generatedProducts.push({
        product_id: productCount,
        company, pName, desc, category: d.cat, domainId, price, regionId, releaseDate, version
      });
      
      await pool.query(`INSERT INTO Product (product_id, product_name, description, category, price, region_id) VALUES (?, ?, ?, ?, ?, ?)`, 
        [productCount, pName, desc, d.cat, price, regionId]
      );
    }
  }

  // Generate Sales
  const salesData = [];
  const saleProductsData = [];
  
  for (let i = 2000; i < 3500; i++) {
    const userId = Math.floor(Math.random() * 14) + 2;
    const sDate = randomDate(startDate, endDate);
    const regionId = pickWeighted([1, 2, 3, 4], regionWeights);
    const total = Math.round(Math.random() * 20000 + 100);
    salesData.push([i, userId, total, sDate, regionId]);

    const items = Math.floor(Math.random() * 4) + 1;
    for (let j = 0; j < items; j++) {
      const pId = Math.floor(Math.random() * 85) + 1;
      const qty = Math.floor(Math.random() * 50) + 1;
      const uprice = Math.round(Math.random() * 500 + 10);
      saleProductsData.push([i, pId, qty, uprice]);
    }
  }
  
  await pool.query(`INSERT INTO Sale (sale_id, user_id, total_amount, sale_date, region_id) VALUES ?`, [salesData]);
  await pool.query(`INSERT IGNORE INTO Sale_Product (sale_id, product_id, quantity, unit_price) VALUES ?`, [saleProductsData]);

  // Deterministic Trace Generation
  console.log('Generating Mathematically Sound Compliance Traces & Cases...');
  let traceCount = 0;
  let docCount = 0;
  let caseCount = 0;
  let reportCount = 0;

  for (const p of generatedProducts) {
    const evalCount = Math.floor(Math.random() * 3) + 1;
    let lastEvalDate = new Date(p.releaseDate.getTime() + 86400000 * 30); 

    // Find Applicable Regulations
    const applicableRegs = regulationsRows.filter((reg: any) => 
      reg.domain_id === p.domainId && (reg.region_id === p.regionId || reg.region_id === 1)
    );

    // Find Applicable Rules
    let applicableRules: any[] = [];
    for (const reg of applicableRegs) {
      const rules = rulesRows.filter((r: any) => r.version_id === reg.version_id);
      applicableRules = applicableRules.concat(rules);
    }

    if (applicableRules.length === 0) continue; // Skip if no rules

    for (let e = 1; e <= evalCount; e++) {
      traceCount++;
      const isLast = (e === evalCount);
      // Determine target state. If not last eval, more likely to be non-compliant.
      let targetStatus = pickWeighted(['COMPLIANT', 'PARTIALLY_COMPLIANT', 'NON_COMPLIANT'], [20, 50, 30]);
      if (isLast) targetStatus = pickWeighted(['COMPLIANT', 'PARTIALLY_COMPLIANT', 'NON_COMPLIANT', 'PENDING'], [45, 25, 15, 15]);

      if (targetStatus === 'PENDING') continue; // No evaluation yet

      // Map rules to documents required
      let requiredDocs = new Set<number>();
      applicableRules.forEach(rule => {
        const ev = ruleEvidenceRows.find((re: any) => re.rule_id === rule.rule_id);
        if (ev) requiredDocs.add(ev.type_id);
      });

      // Generate Documents based on Target Status
      const uploadedDocTypes = new Set<number>();
      for (const typeId of requiredDocs) {
        if (targetStatus === 'COMPLIANT') {
           uploadedDocTypes.add(typeId);
        } else if (targetStatus === 'PARTIALLY_COMPLIANT') {
           if (Math.random() > 0.3) uploadedDocTypes.add(typeId);
        } else {
           if (Math.random() > 0.7) uploadedDocTypes.add(typeId);
        }
      }

      // Insert Documents
      let assignedDocs = [];
      for (const typeId of uploadedDocTypes) {
        docCount++;
        const ev = ruleEvidenceRows.find((re: any) => re.type_id === typeId);
        const dType = ev ? ev.doc_type_name : 'Generic_Evidence';
        await pool.query(`INSERT INTO Document (document_id, product_id, document_type, original_filename, file_size, mime_type, status, compliance_status) 
          VALUES (?, ?, ?, ?, ?, ?, 'COMPLIANCE_COMPLETED', 'COMPLETED')`,
          [docCount, p.product_id, dType, `evidence_${dType}_${p.product_id}.pdf`, 102400, 'application/pdf']
        );
        assignedDocs.push(docCount);
      }

      // Evaluate Rules Mathematically
      let passed = 0;
      let failed = 0;
      let rulesLog = [];
      let missingEvidenceViolations = [];

      for (const rule of applicableRules) {
        const ev = ruleEvidenceRows.find((re: any) => re.rule_id === rule.rule_id);
        let status = 'PASS';
        let reason = 'Evidence requirements satisfied.';
        let missing = null;
        
        if (ev && !uploadedDocTypes.has(ev.type_id)) {
          status = 'FAIL';
          reason = 'Missing required compliance evidence.';
          missing = ev.doc_type_name;
          failed++;
        } else {
          passed++;
        }
        
        rulesLog.push({
          ruleId: rule.rule_id,
          regulationId: rule.regulation_id,
          versionId: rule.version_id,
          sectionId: rule.section_id,
          clauseId: rule.clause_id,
          reqId: rule.req_id,
          status,
          reason,
          missing
        });
      }

      // Final Math
      const totalRules = passed + failed;
      const score = Math.round((passed / totalRules) * 100);
      let finalStatus = 'COMPLIANT';
      if (failed > 0 && passed > 0) finalStatus = 'PARTIALLY_COMPLIANT';
      if (failed > 0 && passed === 0) finalStatus = 'NON_COMPLIANT';

      // Insert COMPLIANCE_EVALUATION_TRACE
      const decisionConfidence = score;
      const pipelineResults = {
        decisionConfidence,
        trust: [{ overallTrustScore: Math.min(score + 10, 100) }]
      };

      await pool.query(`INSERT INTO COMPLIANCE_EVALUATION_TRACE 
        (evaluation_id, product_id, start_time, end_time, final_status, final_compliance_score, executed_rules, passed_rules, failed_rules, pipeline_results, uploaded_documents) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, 
        [traceCount, p.product_id, lastEvalDate, new Date(lastEvalDate.getTime() + 10000), finalStatus, score, totalRules, passed, failed, JSON.stringify(pipelineResults), JSON.stringify(assignedDocs)]
      );

      // Insert RULE_EXECUTION_LOG
      for (const log of rulesLog) {
        await pool.query(`INSERT INTO RULE_EXECUTION_LOG 
          (evaluation_id, rule_id, regulation_id, version_id, section_id, clause_id, requirement_id, status, reason, score_contribution) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [traceCount, log.ruleId, log.regulationId, log.versionId, log.sectionId, log.clauseId, log.reqId, log.status, log.reason, log.status === 'PASS' ? 10 : 0]
        );
      }

      // Insert Compliance_Report
      reportCount++;
      const [reportResult] = await pool.query<mysql.ResultSetHeader>(`INSERT INTO Compliance_Report (product_id, status, score, timestamp) VALUES (?, ?, ?, ?)`,
        [p.product_id, finalStatus, score, lastEvalDate]
      );
      const reportId = reportResult.insertId;

      // Insert Violations
      for (const log of rulesLog) {
        if (log.status === 'FAIL') {
          await pool.query(`INSERT INTO Violation (report_id, rule_id, reason, missing_evidence) VALUES (?, ?, ?, ?)`,
            [reportId, log.ruleId, log.reason, log.missing]
          );

          if (Math.random() > 0.5) {
            caseCount++;
            await pool.query(`INSERT INTO COMPLIANCE_CASE (case_id, product_id, report_id, regulation_version_id, rule_id, title, status, priority, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [caseCount, p.product_id, reportId, log.versionId, log.ruleId, 'Missing Evidence Compliance Violation', pickRandom(['OPEN', 'IN_PROGRESS', 'RESOLVED']), pickRandom(['HIGH', 'MEDIUM', 'LOW']), Math.floor(Math.random() * 14) + 2, lastEvalDate]
            );
          }
        }
      }

      lastEvalDate = new Date(lastEvalDate.getTime() + 86400000 * 180); 
    }
  }

  console.log(`Enterprise Seed Complete:`);
  console.log(`- 85 Products`);
  console.log(`- 250 Sales`);
  console.log(`- ${traceCount} Evaluations`);
  console.log(`- ${reportCount} Reports`);
  console.log(`- ${docCount} Documents`);
  console.log(`- ${caseCount} Cases`);
}
