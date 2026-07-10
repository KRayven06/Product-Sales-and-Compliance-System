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

export async function evaluateCompliance(pool: any, productId: number, regionId: number | null, productRow: any) {
  // 1. Map category to RKMS_Domain
  const category = productRow.category;
  
  let domainName = category;
  if (category === 'SaaS' || category === 'Software') domainName = 'SaaS';
  
  const [domainRows] = await pool.query('SELECT * FROM RKMS_Domain WHERE name = ?', [domainName]);
  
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

  if (domainRows.length === 0) {
    report.status = 'PENDING';
    return { hasViolations: false, complianceChecks: [], confidence_score: 100, finalStatus: 'PENDING', report };
  }
  
  const domainId = domainRows[0].domain_id;

  // 2. Fetch Regulations
  const [regs] = await pool.query(
    'SELECT * FROM RKMS_Regulation WHERE domain_id = ? AND (region_id = ? OR region_id = 1)', 
    [domainId, regionId || 1]
  );
  const regulations: any[] = regs;

  if (regulations.length === 0) {
    report.status = 'PENDING';
    return { hasViolations: false, complianceChecks: [], confidence_score: 100, finalStatus: 'PENDING', report };
  }

  report.applicableRegulations = regulations.map(r => r.name);

  // 3. Fetch Documents & Parse OCR
  const [docs] = await pool.query('SELECT * FROM Document WHERE product_id = ?', [productId]);
  const documents: any[] = docs;

  let extractedFields: any = {};
  for (const doc of documents) {
    if (doc.parsed_json) {
      const parsed = typeof doc.parsed_json === 'string' ? JSON.parse(doc.parsed_json) : doc.parsed_json;
      extractedFields = { ...extractedFields, ...parsed };
    }
  }

  const extData = typeof productRow.extended_compliance_data === 'string' 
    ? JSON.parse(productRow.extended_compliance_data) 
    : productRow.extended_compliance_data || {};
  
  const payloadToEvaluate = { ...extData, ...extractedFields };

  // 4. Normalize to Canonical Model
  const canonicalModel = await normalizeToCanonicalModel(pool, domainId, extractedFields, payloadToEvaluate);

  const failedRegNames = new Set<string>();
  const passedRegNames = new Set<string>();

  // 5. Evaluate Rules (V2 Execution Engine)
  for (const reg of regulations) {
    let regFailed = false;

    // Fetch the active version
    const [versionRows] = await pool.query(
      'SELECT version_id FROM RKMS_Regulation_Version WHERE regulation_id = ? AND status = "ACTIVE" ORDER BY effective_date DESC LIMIT 1',
      [reg.regulation_id]
    );
    if (versionRows.length === 0) continue;
    const versionId = versionRows[0].version_id;

    // Fetch structured rules
    const [rules] = await pool.query(`
      SELECT r.*, req.description as req_desc, c.raw_text as clause_text 
      FROM RKMS_Rule r
      JOIN RKMS_Requirement req ON r.req_id = req.req_id
      JOIN RKMS_Clause c ON req.clause_id = c.clause_id
      JOIN RKMS_Section s ON c.section_id = s.section_id
      WHERE s.version_id = ? AND r.status = 'ACTIVE'
    `, [versionId]);

    for (const rule of (rules as any[])) {
      report.totalRules++;
      let passed = true;
      let missingEvidence = '';

      const fieldValue = canonicalModel[rule.expected_field] || null;

      // Evidence Checking
      const [evidenceRows] = await pool.query('SELECT document_type_needed FROM RKMS_Rule_Evidence WHERE rule_id = ?', [rule.rule_id]);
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
          severity: rule.severity,
          description: rule.rule_name,
          legalReference: rule.clause_text, // Points to original regulation text
          recommendedFix: rule.recommendation,
          missingEvidence
        });
      }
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

  return { 
    hasViolations: report.violationsCount > 0, 
    complianceChecks, 
    confidence_score: report.score, 
    finalStatus: report.status,
    report 
  };
}
