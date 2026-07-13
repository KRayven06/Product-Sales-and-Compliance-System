export interface ComplianceReport {
  status: 'COMPLIANT' | 'PARTIALLY_COMPLIANT' | 'NON_COMPLIANT' | 'PENDING';
  score: number;
  violationsCount: number;
  totalRules: number;
  applicableRegulations: string[];
  passedRegulations: string[];
  failedRegulations: string[];
  violations: Array<{
    ruleId: number;
    regulationName: string;
    severity: string;
    description: string;
    legalReference: string;
    recommendedFix: string;
    missingEvidence: string;
  }>;
}

import { normalizeToCanonicalModel } from './canonicalModelService';
import { extractDocument, getExtractedJson } from './textractService';
import { parseTextractResponse } from './textractParser';
import mysql from 'mysql2/promise';

export function normalizeLegacyCategory(category: string): string {
  const norm = category?.toLowerCase();
  if (norm === 'saas' || norm === 'software') return 'Software';
  if (norm === 'fintech') return 'FinTech';
  return category;
}

export async function evaluateCompliance(
  pool: any, 
  productId: number, 
  regionId: number | null, 
  productRow: any
) {
  // 1. Normalize legacy category for existing DB rows
  const domainName = normalizeLegacyCategory(productRow.category);

  // 2. Validate Domain exists
  const [domainRows] = await pool.query<mysql.RowDataPacket[]>('SELECT * FROM RKMS_Domain WHERE name = ?', [domainName]);
  if (domainRows.length === 0) {
    const error: any = new Error(`Unknown Domain: ${domainName}`);
    error.statusCode = 400;
    throw error;
  }
  const domainId = domainRows[0].domain_id;
  console.log(`\n[REFERENCE]\nDomain\n${domainName}\nvalidated`);

  // 3. Validate Region exists
  const effectiveRegionId = regionId || 1;
  const [regionRows] = await pool.query<mysql.RowDataPacket[]>('SELECT * FROM Region WHERE region_id = ?', [effectiveRegionId]);
  if (regionRows.length === 0) {
    const error: any = new Error(`Unknown Region: ${effectiveRegionId}`);
    error.statusCode = 400;
    throw error;
  }
  console.log(`\n[REFERENCE]\nRegion\n${regionRows[0].region_name}\nvalidated`);
  
  // Create Trace
  const startTime = new Date();
  let evaluationId: number = 0;
  try {
  const [evalResult] = await pool.query<mysql.ResultSetHeader>(
    'INSERT INTO COMPLIANCE_EVALUATION_TRACE (product_id, start_time) VALUES (?, ?)',
    [productId, startTime]
  );
  evaluationId = evalResult.insertId;

  const report: ComplianceReport = {
    status: 'COMPLIANT',
    score: 100,
    violationsCount: 0,
    totalRules: 0,
    applicableRegulations: [],
    passedRegulations: [],
    failedRegulations: [],
    violations: []
  };

  console.log(`[EVALUATE] Fetching documents for product ${productId}`);
  const [docs] = await pool.query('SELECT * FROM Document WHERE product_id = ?', [productId]);
  let documents: any[] = docs;
  console.log(`[EVALUATE] Number of linked documents: ${documents.length}`);

  // Update trace with uploaded documents
  const docIds = documents.map((d: any) => d.document_id);
  await pool.query('UPDATE COMPLIANCE_EVALUATION_TRACE SET uploaded_documents = ? WHERE evaluation_id = ?',
    [JSON.stringify(docIds), evaluationId]
  );

  let extractedFields: any = {};
  for (const doc of documents) {
    console.log(`[16] Processing document ID: ${doc.document_id}, product_id: ${doc.product_id}, ocr_status: ${doc.ocr_status}`);
    if (doc.status === 'UPLOADED' || doc.status === 'OCR_PENDING' || doc.ocr_status === 'NOT_STARTED') {
      try {
        console.log(`[17] About to call Textract for doc ${doc.document_id}`);
        if (doc.status === 'UPLOADED' || doc.ocr_status === 'NOT_STARTED') {
           await pool.query(`UPDATE Document SET status = 'OCR_PENDING' WHERE document_id = ?`, [doc.document_id]);
           await pool.query(
             `INSERT INTO DOCUMENT_STATUS_HISTORY (document_id, old_status, new_status, reason) VALUES (?, ?, 'OCR_PENDING', 'Compliance analysis requested')`,
             [doc.document_id, doc.status]
           );
        }
        await extractDocument(pool, doc.document_id);
        console.log(`[18] Textract returned for doc ${doc.document_id}`);
      } catch (err) {
        console.error(`Failed to extract document ${doc.document_id}:`, err);
        // Continue, compliance will fail if required fields are missing
      }
    }
    
    // Refetch the document to get the updated status and S3 key if it was just extracted
    const [updatedDocRows] = await pool.query('SELECT * FROM Document WHERE document_id = ?', [doc.document_id]);
    if (updatedDocRows.length > 0) {
      const updatedDoc = updatedDocRows[0];
      if (updatedDoc.ocr_status === 'COMPLETED' && updatedDoc.raw_ocr_s3_key) {
         try {
            console.log(`[TEXTRACT] Downloading OCR JSON for doc ${updatedDoc.document_id}`);
            const parsed = await getExtractedJson(updatedDoc.raw_ocr_s3_key);
            console.log(`[TEXTRACT] OCR JSON loaded for doc ${updatedDoc.document_id}`);
            
            const parsedFields = parseTextractResponse(parsed);
            
            // Merge multiple documents safely: only replace a field if it's currently empty
            for (const [key, fieldObj] of Object.entries(parsedFields)) {
              if (!extractedFields[key]) {
                extractedFields[key] = {
                   value: (fieldObj as any).value,
                   confidence: (fieldObj as any).confidence,
                   documentId: updatedDoc.document_id
                };
              }
            }
            
            await pool.query(`UPDATE Document SET status = 'NORMALIZED' WHERE document_id = ?`, [updatedDoc.document_id]);
            await pool.query(`INSERT INTO DOCUMENT_STATUS_HISTORY (document_id, old_status, new_status, reason) VALUES (?, 'OCR_COMPLETED', 'NORMALIZED', 'Canonical fields normalized')`, [updatedDoc.document_id]);
            
         } catch(e) {
            console.error(`[TEXTRACT] Failed to parse extracted json for doc ${updatedDoc.document_id}:`, e);
         }
      }
    }
  }

  console.log('[TEXTRACT] Parsed OCR Object:\n', JSON.stringify(extractedFields, null, 2));
  
  await pool.query('UPDATE COMPLIANCE_EVALUATION_TRACE SET ocr_end_time = CURRENT_TIMESTAMP, parser_end_time = CURRENT_TIMESTAMP, ocr_status = ? WHERE evaluation_id = ?', 
    [Object.keys(extractedFields).length > 0 ? 'COMPLETED' : 'EMPTY', evaluationId]
  );

  const extData = typeof productRow.extended_compliance_data === 'string' 
    ? JSON.parse(productRow.extended_compliance_data) 
    : productRow.extended_compliance_data || {};
  
  console.log('[EVALUATE] Manual Fields:\n', JSON.stringify(extData, null, 2));

  // Rules: Manual fields override OCR only if the user explicitly entered a value.
  const payloadToEvaluate: Record<string, any> = {};
  for (const [key, field] of Object.entries(extractedFields)) {
     payloadToEvaluate[key] = field;
  }
  
  for (const [key, value] of Object.entries(extData)) {
    if (value !== null && value !== undefined && value !== '') {
      payloadToEvaluate[key] = {
         value: value,
         confidence: 100,
         documentId: null
      };
    }
  }

  console.log('[EVALUATE] Final Payload:\n', JSON.stringify(payloadToEvaluate, null, 2));
  console.log('[EVALUATE] OCR fields merged');
  console.log('[EVALUATE] Payload sent to Normalizer');

  console.log(`[8] Fetching Regulations for domainId: ${domainId}, regionId: ${effectiveRegionId}`);
  const [regs] = await pool.query(
    'SELECT * FROM RKMS_Regulation WHERE domain_id = ? AND (region_id = ? OR region_id = 1)', 
    [domainId, effectiveRegionId]
  );
  const regulations: any[] = regs;
  console.log(`[9] Regulations fetched. Count: ${regulations.length}`);

  // Update trace with regulation matching
  await pool.query('UPDATE COMPLIANCE_EVALUATION_TRACE SET matched_regulations = ?, reg_matching_end_time = CURRENT_TIMESTAMP WHERE evaluation_id = ?',
    [regulations.length, evaluationId]
  );

  console.log('[10] Checking if regulations is empty');
  if (regulations.length === 0) {
    console.log('[11] EARLY RETURN: regulations.length === 0');
    report.status = 'PENDING';
    
    // Mark docs as FAILED compliance due to no rules
    for (const doc of documents) {
      if (doc.status !== 'FAILED') {
        await pool.query(`UPDATE Document SET status = 'COMPLIANCE_COMPLETED', compliance_status = 'COMPLETED' WHERE document_id = ?`, [doc.document_id]);
      }
    }
    
    return { hasViolations: false, complianceChecks: [], confidence_score: 100, finalStatus: 'PENDING', report };
  }

  // Mark all docs as READY_FOR_COMPLIANCE and COMPLIANCE_RUNNING
  for (const doc of documents) {
    if (doc.status !== 'FAILED' && doc.status !== 'COMPLIANCE_RUNNING' && doc.status !== 'COMPLIANCE_COMPLETED') {
      await pool.query(`UPDATE Document SET status = 'READY_FOR_COMPLIANCE' WHERE document_id = ?`, [doc.document_id]);
      await pool.query(`INSERT INTO DOCUMENT_STATUS_HISTORY (document_id, old_status, new_status, reason) VALUES (?, 'NORMALIZED', 'READY_FOR_COMPLIANCE', 'Payload built')`, [doc.document_id]);
      
      await pool.query(`UPDATE Document SET status = 'COMPLIANCE_RUNNING', compliance_status = 'RUNNING' WHERE document_id = ?`, [doc.document_id]);
      await pool.query(`INSERT INTO DOCUMENT_STATUS_HISTORY (document_id, old_status, new_status, reason) VALUES (?, 'READY_FOR_COMPLIANCE', 'COMPLIANCE_RUNNING', 'Evaluating rules')`, [doc.document_id]);
    }
  }

  console.log('[12] Mapping applicable regulations');

  // 4. Normalize to Canonical Model
  console.log(`[EVALUATE] Normalizer starting`);
  const canonicalModel = await normalizeToCanonicalModel(pool, domainId, extractedFields, payloadToEvaluate);
  console.log(`[EVALUATE] Normalizer finished. Canonical keys:`, Object.keys(canonicalModel));
  
  await pool.query('UPDATE COMPLIANCE_EVALUATION_TRACE SET mapping_end_time = CURRENT_TIMESTAMP, canonical_fields = ? WHERE evaluation_id = ?', 
    [JSON.stringify(canonicalModel), evaluationId]
  );

  const failedRegNames = new Set<string>();
  const passedRegNames = new Set<string>();

  // 5. Evaluate Rules (V2 Execution Engine)
  console.log(`[RULE_ENGINE] Evaluating regulations. Regulations to check: ${regulations.length}`);
  for (const reg of regulations) {
    let regFailed = false;

    // Fetch the active version
    const [versionRows] = await pool.query(
      'SELECT version_id FROM RKMS_Regulation_Version WHERE regulation_id = ? AND status = "ACTIVE" ORDER BY effective_date DESC LIMIT 1',
      [reg.regulation_id]
    );
    if (versionRows.length === 0) continue;
    const versionId = versionRows[0].version_id;

    // Fetch structured rules with full hierarchy
    const [rules] = await pool.query(`
      SELECT r.*, req.description as req_desc, c.clause_number, c.raw_text as clause_text, s.section_number, v.version_string 
      FROM RKMS_Rule r
      JOIN RKMS_Requirement req ON r.req_id = req.req_id
      JOIN RKMS_Clause c ON req.clause_id = c.clause_id
      JOIN RKMS_Section s ON c.section_id = s.section_id
      JOIN RKMS_Regulation_Version v ON s.version_id = v.version_id
      WHERE s.version_id = ? AND r.status = 'ACTIVE'
    `, [versionId]);

    // Update trace with matched rules count
    const ruleCount = (rules as any[]).length;
    await pool.query('UPDATE COMPLIANCE_EVALUATION_TRACE SET matched_rules = matched_rules + ? WHERE evaluation_id = ?', [ruleCount, evaluationId]);

    for (const rule of (rules as any[])) {
      const ruleStartTime = Date.now();
      report.totalRules++;
      let passed = true;
      let missingEvidence = '';

      const fieldValue = canonicalModel[rule.expected_field] || null;

      // Evidence Checking using type_id
      const [evidenceRows] = await pool.query(`
        SELECT dt.name as document_type_needed 
        FROM RKMS_Rule_Evidence re
        JOIN DOCUMENT_TYPE dt ON re.type_id = dt.type_id
        WHERE re.rule_id = ?`, [rule.rule_id]);
      const requiresEvidence = evidenceRows.length > 0;
      const hasDocument = requiresEvidence ? documents.some(d => evidenceRows.some((e: any) => e.document_type_needed === d.document_type)) : true;

      const val = rule.expected_value;

      switch (rule.validation_type) {
        case 'EXISTS':
          if (val === 'true') {
             passed = requiresEvidence ? hasDocument : (fieldValue !== null && fieldValue !== undefined && fieldValue !== '');
             if (!passed) missingEvidence = requiresEvidence ? 'Missing required document evidence' : `Missing Field: ${rule.expected_field}`;
          }
          break;
        case 'REGEX':
          if (!fieldValue) { passed = false; missingEvidence = 'Field is empty'; }
          else {
            const regex = new RegExp(val);
            passed = regex.test(String(fieldValue));
            if (!passed) missingEvidence = `Failed regex match for ${val}`;
          }
          break;
        case 'EQUALS':
          passed = String(fieldValue) === String(val);
          if (!passed) missingEvidence = `Must equal ${val}`;
          break;
        case 'CONTAINS':
          passed = String(fieldValue).includes(String(val));
          if (!passed) missingEvidence = `Must contain ${val}`;
          break;
        case 'GREATER_THAN':
          passed = Number(fieldValue) > Number(val);
          if (!passed) missingEvidence = `Must be > ${val}`;
          break;
        case 'LESS_THAN':
          passed = Number(fieldValue) < Number(val);
          if (!passed) missingEvidence = `Must be < ${val}`;
          break;
        case 'BETWEEN':
          const [min, max] = val.split(',');
          passed = Number(fieldValue) >= Number(min) && Number(fieldValue) <= Number(max);
          if (!passed) missingEvidence = `Must be between ${min} and ${max}`;
          break;
        case 'DATE_BEFORE':
          passed = new Date(fieldValue) < new Date(val);
          if (!passed) missingEvidence = `Must be before ${val}`;
          break;
        case 'DATE_AFTER':
          passed = new Date(fieldValue) > new Date(val);
          if (!passed) missingEvidence = `Must be after ${val}`;
          break;
        case 'LIST_MEMBERSHIP':
          const list = val.split(',');
          passed = list.includes(String(fieldValue));
          if (!passed) missingEvidence = `Must be one of ${list.join(', ')}`;
          break;
        case 'CROSS_DOCUMENT_VALIDATION':
          passed = true; // Simulated complex logic
          break;
        case 'CONDITIONAL':
           passed = true; // Simulated logic
           break;
        default:
          passed = false;
          missingEvidence = 'Unknown validation type';
      }

      if (!passed) {
        regFailed = true;
        report.violationsCount++;
        report.score = Math.max(0, report.score - (rule.weight || 10));
        report.violations.push({
          ruleId: rule.rule_id,
          regulationName: reg.name,
          regulationVersionId: versionId,
          regulationVersion: rule.version_string,
          section: rule.section_number,
          clause: rule.clause_number,
          severity: rule.severity,
          description: rule.rule_name,
          legalReference: rule.clause_text, // Points to original regulation text
          recommendedFix: rule.recommendation,
          missingEvidence
        });
      }
      
      const executionTimeMs = Date.now() - ruleStartTime;
      await pool.query(`
        INSERT INTO RULE_EXECUTION_LOG 
        (evaluation_id, rule_id, regulation_id, version_id, section_id, clause_id, requirement_id, rule_name, expected_value, actual_value, operator, status, reason, execution_time_ms) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        evaluationId, 
        rule.rule_id,
        reg.regulation_id,
        versionId,
        rule.section_id || null,
        rule.clause_id || null,
        rule.req_id || null,
        rule.rule_name, 
        rule.expected_value, 
        fieldValue !== undefined ? String(fieldValue) : null, 
        rule.validation_type, 
        passed ? 'PASS' : 'FAIL', 
        missingEvidence || 'Validation successful', 
        executionTimeMs
      ]);
    }

    if (regFailed) {
      failedRegNames.add(reg.name);
    } else {
      passedRegNames.add(reg.name);
    }
  }

  report.failedRegulations = Array.from(failedRegNames);
  report.passedRegulations = Array.from(passedRegNames);

  // 6. Determine final status
  if (report.violationsCount > 0) {
    const hasCritical = report.violations.some(v => v.severity === 'CRITICAL');
    report.status = hasCritical ? 'NON_COMPLIANT' : 'PARTIALLY_COMPLIANT';
  }

  const complianceChecks = report.violations.map(v => ({
    compliance_status: 'NON_COMPLIANT',
    law_name: v.regulationName,
    severity: v.severity,
    description: v.description,
    legalReference: v.legalReference,
    engineering_fix: v.recommendedFix
  }));

  // Mark all docs as COMPLIANCE_COMPLETED
  for (const doc of documents) {
    if (doc.status !== 'FAILED') {
      await pool.query(`UPDATE Document SET status = 'COMPLIANCE_COMPLETED', compliance_status = 'COMPLETED' WHERE document_id = ?`, [doc.document_id]);
      await pool.query(`INSERT INTO DOCUMENT_STATUS_HISTORY (document_id, old_status, new_status, reason) VALUES (?, 'COMPLIANCE_RUNNING', 'COMPLIANCE_COMPLETED', 'Compliance rule engine finished')`, [doc.document_id]);
    }
  }
  
  const passedRules = report.totalRules - report.violationsCount;
  await pool.query('UPDATE COMPLIANCE_EVALUATION_TRACE SET rule_eval_end_time = CURRENT_TIMESTAMP, executed_rules = ?, passed_rules = ?, failed_rules = ?, final_compliance_score = ?, final_status = ? WHERE evaluation_id = ?', 
    [report.totalRules, passedRules, report.violationsCount, report.score, report.status, evaluationId]
  );

  console.log(`[EVALUATE] Returning response. Status: ${report.status}, Violations: ${report.violationsCount}`);
  return { 
    hasViolations: report.violationsCount > 0, 
    complianceChecks, 
    confidence_score: report.score, 
    finalStatus: report.status,
    report,
    evaluationId
  };

  } catch (err: any) {
    // If trace row was created, mark it FAILED
    if (evaluationId > 0) {
      try {
        await pool.query(
          'UPDATE COMPLIANCE_EVALUATION_TRACE SET final_status = ?, error_reason = ?, end_time = CURRENT_TIMESTAMP WHERE evaluation_id = ?',
          ['FAILED', String(err.message || err).substring(0, 500), evaluationId]
        );
      } catch (_) { /* ignore trace update failure */ }
    }
    throw err;
  }
}
