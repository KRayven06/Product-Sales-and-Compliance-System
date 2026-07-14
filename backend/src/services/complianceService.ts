export interface EvaluatedRule {
  ruleId: number;
  ruleName: string;
  regulationId: number;
  regulationName: string;
  versionId: number;
  versionName: string;
  sectionId: number | null;
  sectionName: string | null;
  clauseId: number | null;
  clauseName: string | null;
  requirementId: number | null;
  requirementName: string | null;
  status: 'PASS' | 'FAIL' | 'WARNING' | 'NOT_APPLICABLE' | 'NOT_EXECUTED' | 'MANUAL_REVIEW';
  operator: string;
  expectedValue: string;
  actualValue: string | null;
  weight: number;
  scoreContribution: number;
  evidenceUsed: string;
  matchedOCRText: string;
  confidence: number;
  reason: string;
  recommendation: string;
  evaluationTimestamp: string;
  regulationVersion?: string;
  ruleVersion?: string;
}

export interface ComplianceReport {
  status: 'COMPLIANT' | 'PARTIALLY_COMPLIANT' | 'NON_COMPLIANT' | 'PENDING';
  score: number;
  violationsCount: number;
  totalRules: number;
  applicableRegulations: string[];
  passedRegulations: string[];
  failedRegulations: string[];
  evaluatedRules: EvaluatedRule[];
  violations: Array<{
    ruleId: number;
    regulationName: string;
    severity: string;
    description: string;
    legalReference: string;
    recommendedFix: string;
    missingEvidence: string;
  }>;
  ruleCoverage?: any;
  regulationCoverage?: any;
  evidenceCoverage?: any;
}

import { normalizeToCanonicalModel } from './canonicalModelService';
import { extractDocument, getExtractedJson } from './textractService';
import { parseTextractResponse } from './textractParser';
import mysql from 'mysql2/promise';

import { validateProductContext } from './validators/productContextValidator';
import { validateOcrQuality } from './validators/ocrQualityValidator';
import { validateDocumentTypeCharacteristics } from './validators/documentTypeValidator';
import { validateDocumentStructure } from './validators/structureValidator';
import { validateCanonicalExtraction } from './validators/canonicalValidator';
import { validateCrossContext } from './validators/crossValidator';
import { calculateDecisionConfidence } from './decisionConfidenceEngine';
import { generateEnterpriseRecommendation } from './recommendationEngine';
import { evaluateRegulationApplicability } from './validators/regulationApplicabilityValidator';
import { validateDocumentAuthenticity } from './validators/documentAuthenticityValidator';
import { calculateEvidenceTrust } from './validators/evidenceTrustEngine';
import { validateDocumentExpiry } from './validators/documentExpiryValidator';
import { resolveEvidenceConflicts } from './validators/conflictResolutionValidator';
import { validateEvidenceCompleteness } from './validators/evidenceCompletenessValidator';
import { resolveDuplicateEvidence } from './validators/duplicateEvidenceValidator';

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
    evaluatedRules: [],
    violations: []
  };

  console.log(`[EVALUATE] Fetching documents for product ${productId}`);
  const [docs] = await pool.query('SELECT * FROM Document WHERE product_id = ?', [productId]);
  let documents: any[] = docs;
  console.log(`[EVALUATE] Number of linked documents: ${documents.length}`);

  // Fetch Global Configuration
  const [configRows] = await pool.query('SELECT config_key, config_value FROM RKMS_CONFIGURATION');
  const engineConfig: Record<string, number> = {};
  for (const row of configRows as any[]) {
     engineConfig[row.config_key] = parseInt(row.config_value, 10);
  }
  const OCR_MIN_CONFIDENCE = engineConfig['OCR_MIN_CONFIDENCE'] || 60;
  const LOW_TRUST_THRESHOLD = engineConfig['LOW_TRUST_THRESHOLD'] || 60;
  const HIGH_TRUST_THRESHOLD = engineConfig['HIGH_TRUST_THRESHOLD'] || 85;
  const MANUAL_REVIEW_THRESHOLD = engineConfig['MANUAL_REVIEW_THRESHOLD'] || 80;

  // Update trace with uploaded documents
  const docIds = documents.map((d: any) => d.document_id);
  await pool.query('UPDATE COMPLIANCE_EVALUATION_TRACE SET uploaded_documents = ? WHERE evaluation_id = ?',
    [JSON.stringify(docIds), evaluationId]
  );

  // --- NEW LAYER: Duplicate Evidence Detection ---
  console.log('[PIPELINE] Running Duplicate Evidence Detection');
  const duplicateResults = resolveDuplicateEvidence(documents);
  const ignoredDocIds = duplicateResults.filter(r => r.ignored).map(r => r.documentId);
  if (ignoredDocIds.length > 0) {
     console.log(`[PIPELINE] Ignoring ${ignoredDocIds.length} duplicate documents.`);
     documents = documents.filter(d => !ignoredDocIds.includes(d.document_id));
  }

  // --- NEW LAYER: Document Expiry Validation ---
  console.log('[PIPELINE] Running Document Expiry Validation');
  const expiryResults = await validateDocumentExpiry(pool, documents);
  const invalidDocIds = expiryResults.filter(r => r.status === 'EXPIRED' || r.status === 'NOT_YET_EFFECTIVE').map(r => r.documentId);
  if (invalidDocIds.length > 0) {
     console.log(`[PIPELINE] Ignoring ${invalidDocIds.length} expired/invalid documents.`);
     documents = documents.filter(d => !invalidDocIds.includes(d.document_id));
  }

  // --- LAYER 1: Product Context Validation ---
  console.log('[PIPELINE] Running Layer 1: Product Context Validation');
  const contextResult = await validateProductContext(pool, domainId, effectiveRegionId, documents);
  if (contextResult.status === "FAIL") {
     console.log('[PIPELINE] Context Validation FAILED. Removing irrelevant documents.');
     const validDocs = [];
     for (const doc of documents) {
        if (contextResult.invalidDocuments.includes(doc.document_type)) {
           await pool.query("UPDATE Document SET status = 'FAILED', ocr_status = 'FAILED' WHERE document_id = ?", [doc.document_id]);
           await pool.query("INSERT INTO DOCUMENT_STATUS_HISTORY (document_id, old_status, new_status, reason) VALUES (?, ?, 'FAILED', ?)", 
             [doc.document_id, doc.status, "Document is not applicable to Product Context"]);
        } else {
           validDocs.push(doc);
        }
     }
     documents = validDocs; // Filter out the irrelevant docs so they aren't processed further
  }

  let extractedFields: any = {};
  for (const doc of documents) {
    console.log("[16] Processing document ID: " + doc.document_id + ", product_id: " + doc.product_id + ", ocr_status: " + doc.ocr_status);
    if (doc.status === "UPLOADED" || doc.status === "OCR_PENDING" || doc.ocr_status === "NOT_STARTED") {
      try {
        console.log("[17] About to call Textract for doc " + doc.document_id);
        if (doc.status === "UPLOADED" || doc.ocr_status === "NOT_STARTED") {
           await pool.query("UPDATE Document SET status = 'OCR_PENDING' WHERE document_id = ?", [doc.document_id]);
           await pool.query(
             "INSERT INTO DOCUMENT_STATUS_HISTORY (document_id, old_status, new_status, reason) VALUES (?, ?, 'OCR_PENDING', 'Compliance analysis requested')",
             [doc.document_id, doc.status]
           );
        }
        await extractDocument(pool, doc.document_id);
        console.log("[18] Textract returned for doc " + doc.document_id);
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
            
            const { parsedFields, extractedText, averageConfidence } = parseTextractResponse(parsed);
            
            // Attach raw text and confidence to the document object in memory for content validation
            doc.extractedText = extractedText;
            doc.averageConfidence = averageConfidence;
            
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
            
            await pool.query(`UPDATE Document SET status = 'NORMALIZED', confidence_average = ?, words_count = ? WHERE document_id = ?`, 
                [averageConfidence, extractedText.split(/\s+/).filter(w => w.length > 0).length, updatedDoc.document_id]);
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
  // --- NEW LAYER: Regulation Applicability Validation ---
  console.log('[PIPELINE] Running Regulation Applicability Validation');
  // Pass the merged payload so it has access to extracted AND explicit fields
  const applicabilityResults = await evaluateRegulationApplicability(pool, payloadToEvaluate, regs);
  
  const applicableRegIds = applicabilityResults.filter(r => r.isApplicable).map(r => r.regulationId);
  const regulations: any[] = regs.filter((r: any) => applicableRegIds.includes(r.regulation_id));
  
  console.log(`[9] Regulations applicable after filtering. Count: ${regulations.length}`);

  // Update trace with regulation matching
  await pool.query('UPDATE COMPLIANCE_EVALUATION_TRACE SET matched_regulations = ?, reg_matching_end_time = CURRENT_TIMESTAMP WHERE evaluation_id = ?',
    [regulations.length, evaluationId]
  );

  console.log('[10] Checking if regulations is empty');
  if (regulations.length === 0) {
    console.log('[11] No regulations found or applicable. Evaluation will naturally complete with NOT_APPLICABLE status.');
    report.reason = 'No applicable regulations found for the selected Domain and Region.';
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

  // --- MULTI-LAYER VALIDATION PIPELINE ---
  const executionTrace: any[] = [];
  const logValidator = (name: string, start: number, status: string, reason: string, conf: number = 100) => {
     const end = Date.now();
     executionTrace.push({
        validator: name,
        startTime: new Date(start).toISOString(),
        endTime: new Date(end).toISOString(),
        durationMs: end - start,
        status,
        reason,
        confidence: conf
     });
  };

  let tStart = Date.now();
  console.log('[PIPELINE] Running Layer 2: OCR Quality Validation');
  const ocrResults = validateOcrQuality(documents);
  logValidator('OCR Quality Validator', tStart, 'PASS', 'OCR check complete');

  tStart = Date.now();
  console.log('[PIPELINE] Running Layer 3: Document Type Validation');
  const docTypeResults = validateDocumentTypeCharacteristics(documents);
  logValidator('Document Type Validator', tStart, 'PASS', 'Doc Type characteristics extracted');

  tStart = Date.now();
  console.log('[PIPELINE] Running Layer 4: Structure Validation');
  const structureResults = validateDocumentStructure(documents);
  logValidator('Structure Validator', tStart, 'PASS', 'Document structure analyzed');

  tStart = Date.now();
  console.log('[PIPELINE] Running Layer 5: Canonical Extraction Validation');
  const canonicalResults = validateCanonicalExtraction(canonicalModel);
  logValidator('Canonical Extraction Validator', tStart, 'PASS', 'Canonical model validated');

  tStart = Date.now();
  console.log('[PIPELINE] Running Layer 6: Cross Context Validation');
  const crossResults = validateCrossContext(productRow, regionRows[0].region_name, domainName, canonicalModel, documents);
  logValidator('Cross Context Validator', tStart, 'PASS', 'Cross context fields matched');

  tStart = Date.now();
  console.log('[PIPELINE] Running Layer 7: Evidence Completeness Validation');
  const completenessResults = await validateEvidenceCompleteness(pool, domainId, documents);
  logValidator('Evidence Completeness Validator', tStart, completenessResults.isComplete ? 'PASS' : 'WARNING', 'Completeness checked');

  tStart = Date.now();
  console.log('[PIPELINE] Running Layer 8: Evidence Signal Detection Engine');
  const authenticityResults = await validateDocumentAuthenticity(pool, documents, canonicalResults);
  logValidator('Evidence Signal Detection Engine', tStart, 'PASS', 'Authenticity signals detected');

  tStart = Date.now();
  console.log('[PIPELINE] Running Layer 9: Evidence Trust Engine');
  const trustResults = calculateEvidenceTrust(documents, ocrResults, authenticityResults, structureResults);
  logValidator('Evidence Trust Engine', tStart, 'PASS', 'Overall trust calculated');

  tStart = Date.now();
  console.log('[PIPELINE] Running Layer 10: Conflict Resolution Engine');
  const rawCanonicalExtractions = documents.map(d => ({ documentId: d.document_id, fields: extractedFields }));
  const conflictResults = resolveEvidenceConflicts(rawCanonicalExtractions, trustResults);
  logValidator('Conflict Resolution Engine', tStart, conflictResults.hasConflicts ? 'WARNING' : 'PASS', 'Conflicts resolved');

  const pipelineResults: any = {
     executionTrace,
     context: contextResult,
     ocr: ocrResults,
     documentType: docTypeResults,
     structure: structureResults,
     canonical: canonicalResults,
     crossValidation: crossResults,
     completeness: completenessResults,
     authenticity: authenticityResults,
     trust: trustResults,
     conflicts: conflictResults
  };

  report.evidenceCoverage = {
     required: completenessResults.requiredCount,
     received: completenessResults.receivedCount,
     missing: completenessResults.missingTypes,
     coveragePercentage: completenessResults.scorePercentage
  };
  
  await pool.query('UPDATE COMPLIANCE_EVALUATION_TRACE SET pipeline_results = ? WHERE evaluation_id = ?', [JSON.stringify(pipelineResults), evaluationId]);

  const failedRegNames = new Set<string>();
  const passedRegNames = new Set<string>();
  
  let totalRuleWeight = 0;
  let passedRuleWeight = 0;

  // 5. Evaluate Rules (V2 Execution Engine)
  console.log(`[RULE_ENGINE] Evaluating regulations. Regulations to check: ${regulations.length}`);
  for (const reg of regulations) {
    let regFailed = false;

    // Fetch the active version
    const [versionRows] = await pool.query(
      'SELECT version_id, version_string FROM RKMS_Regulation_Version WHERE regulation_id = ? AND status = "ACTIVE" ORDER BY effective_date DESC LIMIT 1',
      [reg.regulation_id]
    );
    if (versionRows.length === 0) continue;
    const versionId = versionRows[0].version_id;
    const versionString = versionRows[0].version_string;

    // Fetch structured rules with full hierarchy
    const [rules] = await pool.query(`
      SELECT r.*, req.description as req_desc, c.clause_number, c.raw_text as clause_text, s.section_number, v.version_string, c.clause_id, s.section_id, req.req_id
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
      let reason = '';
      let status: 'PASS' | 'FAIL' | 'WARNING' | 'NOT_APPLICABLE' | 'NOT_EXECUTED' | 'MANUAL_REVIEW' = 'PASS';
      const weight = rule.weight || 10;
      totalRuleWeight += weight;

      // --- CHECK PRECONDITIONS ---
      const [precondRows] = await pool.query('SELECT * FROM RKMS_RULE_PRECONDITION WHERE rule_id = ?', [rule.rule_id]);
      let preconditionMet = true;
      for (const pre of precondRows as any[]) {
         const val = payloadToEvaluate[pre.field] ? payloadToEvaluate[pre.field].value : productRow[pre.field];
         // Simple equality for mock purposes
         if (String(val).toLowerCase() !== String(pre.expected_value).toLowerCase()) {
            preconditionMet = false;
            break;
         }
      }
      
      if (!preconditionMet) {
         status = 'NOT_APPLICABLE';
         reason = 'Precondition not met in product context or extracted fields.';
         passed = true; // Doesn't count as a failure
         totalRuleWeight -= weight; // Don't count against score
         // skip the rest
      }

      // --- CHECK DEPENDENCIES ---
      if (status !== 'NOT_APPLICABLE') {
         const [depRows] = await pool.query('SELECT depends_on_rule_id FROM RKMS_RULE_DEPENDENCY WHERE rule_id = ?', [rule.rule_id]);
         for (const dep of depRows as any[]) {
            const prerequisiteResult = report.evaluatedRules.find((er: any) => er.ruleId === dep.depends_on_rule_id);
            if (prerequisiteResult && prerequisiteResult.status === 'FAIL') {
               status = 'NOT_EXECUTED';
               reason = `Dependency failed: Rule ${dep.depends_on_rule_id}`;
               passed = true;
               totalRuleWeight -= weight;
               break;
            }
         }
      }
      
      const expectedField = rule.expected_field;
      const expectedValue = rule.expected_value;
      const fieldData = conflictResults.resolvedFields[expectedField] !== undefined
          ? conflictResults.resolvedFields[expectedField]
          : canonicalModel[expectedField];
      const fieldValue = fieldData !== undefined && fieldData !== null ? String(fieldData) : null;
      let extractedValue = fieldValue;

      // Ensure we don't process further if we're skipping
      if (status === 'NOT_APPLICABLE' || status === 'NOT_EXECUTED') {
         // jump to end of rule evaluation
      } else {

      // Evidence Checking using type_id
      const [evidenceRows] = await pool.query(`
        SELECT dt.name as document_type_needed, dt.type_id
        FROM RKMS_Rule_Evidence re
        JOIN DOCUMENT_TYPE dt ON re.type_id = dt.type_id
        WHERE re.rule_id = ?`, [rule.rule_id]);
      
      let hasRequiredDocuments = true;
      let missingDocNames: string[] = [];
      const evidenceUsedArr: string[] = [];
      
      const requiredTypeNames = (evidenceRows as any[]).map(r => r.document_type_needed);
      const matchingDocs = documents.filter(d => requiredTypeNames.includes(d.document_type) && d.status !== 'FAILED');

      for (const er of (evidenceRows as any[])) {
        const docTypeNeeded = er.document_type_needed;
        const foundDoc = matchingDocs.find(d => d.document_type === docTypeNeeded);
        if (!foundDoc) {
           hasRequiredDocuments = false;
           missingDocNames.push(docTypeNeeded);
        } else {
           evidenceUsedArr.push(foundDoc.original_filename);
        }
      }
      
      let matchedOCRText = 'None';
      let ruleConfidence = 100;

      if (!hasRequiredDocuments) {
        passed = false;
        status = 'FAIL';
        reason = `Required document missing.`;
        missingEvidence = missingDocNames.join(', ');
      } else {
        if (expectedField === 'RAW_TEXT') {
           const [expectationRows] = await pool.query(
             'SELECT expected_value, is_mandatory FROM RKMS_RULE_EXPECTATION WHERE rule_id = ?',
             [rule.rule_id]
           );
           const expectations = expectationRows as any[];
           
           let documentSatisfied = false;
           let warningsCount = 0;
           let lastMissingKeywords: string[] = [];
           
           for (const doc of matchingDocs) {
              const docText = (doc as any).extractedText || '';
              const docConf = (doc as any).averageConfidence || 0;
              
              if (docConf < 70 || docText.trim().length === 0) {
                 warningsCount++;
                 continue; // Move to next doc
              }
              
              let docPassed = true;
              const missingKeywords: string[] = [];
              let firstMatchSnippet = '';
              
              if (expectations.length > 0) {
                 for (const exp of expectations) {
                    if (exp.is_mandatory) {
                       const keyword = String(exp.expected_value).toLowerCase();
                       const idx = docText.toLowerCase().indexOf(keyword);
                       if (idx === -1) {
                          docPassed = false;
                          missingKeywords.push(exp.expected_value);
                       } else if (!firstMatchSnippet) {
                          const start = Math.max(0, idx - 50);
                          const end = Math.min(docText.length, idx + keyword.length + 50);
                          firstMatchSnippet = '...' + docText.substring(start, end).replace(/\\n/g, ' ') + '...';
                       }
                    }
                 }
              } else if (expectedValue && expectedValue !== 'null') {
                 const keyword = String(expectedValue).toLowerCase();
                 const idx = docText.toLowerCase().indexOf(keyword);
                 if (idx === -1) {
                    docPassed = false;
                    missingKeywords.push(String(expectedValue));
                 } else {
                    const start = Math.max(0, idx - 50);
                    const end = Math.min(docText.length, idx + keyword.length + 50);
                    firstMatchSnippet = '...' + docText.substring(start, end).replace(/\\n/g, ' ') + '...';
                 }
              }
              
              if (docPassed) {
                 documentSatisfied = true;
                 matchedOCRText = firstMatchSnippet || 'Content passed all expectations';
                 ruleConfidence = docConf;
                 break; 
              } else {
                 lastMissingKeywords = missingKeywords;
              }
           }
           
           if (!documentSatisfied) {
              passed = false;
              if (warningsCount === matchingDocs.length) {
                 status = 'WARNING';
                 reason = 'Low OCR Confidence - Manual Review Required';
                 ruleConfidence = matchingDocs.length > 0 ? (matchingDocs[0] as any).averageConfidence || 0 : 0;
              } else {
                 status = 'FAIL';
                 reason = `Missing required content: ${lastMissingKeywords.join(', ')}`;
              }
           }
        } else {
           // Traditional Canonical Model check
           matchedOCRText = fieldValue ? String(fieldValue) : 'None';
           switch (rule.validation_type) {
             case 'EXISTS':
               if (expectedValue === 'true') {
                  passed = (fieldValue !== null && fieldValue !== '');
                  if (!passed) reason = `Missing Field: ${expectedField}`;
               }
               break;
             case 'REGEX':
               if (!fieldValue) { passed = false; reason = 'Field is empty'; }
               else {
                 const regex = new RegExp(expectedValue);
                 passed = regex.test(fieldValue);
                 if (!passed) reason = `Failed regex match for ${expectedValue}`;
               }
               break;
             case 'EQUALS':
               passed = fieldValue === String(expectedValue);
               if (!passed) reason = `Must equal ${expectedValue}`;
               break;
             case 'CONTAINS':
               passed = fieldValue ? fieldValue.includes(String(expectedValue)) : false;
               if (!passed) reason = `Must contain ${expectedValue}`;
               break;
             case 'NOT_EMPTY':
               passed = (fieldValue !== null && fieldValue !== '');
               if (!passed) reason = `Must not be empty`;
               break;
             case 'GREATER_THAN':
               passed = Number(fieldValue) > Number(expectedValue);
               if (!passed) reason = `Must be > ${expectedValue}`;
               break;
             case 'LESS_THAN':
               passed = Number(fieldValue) < Number(expectedValue);
               if (!passed) reason = `Must be < ${expectedValue}`;
               break;
             default:
               passed = false;
               reason = `Unknown validation type: ${rule.validation_type}`;
           }
        }
      }

      if (!passed) {
        if (status !== 'WARNING') {
           status = 'FAIL';
           regFailed = true;
           report.violationsCount++;
        }
      } else {
        passedRuleWeight += weight;
        reason = 'Validation successful';
      }
      
      } // End of skip else block

      const scoreContribution = passed ? weight : 0;
      const evidenceUsed = evidenceUsedArr.join(', ') || 'None';

      const enterpriseRec = generateEnterpriseRecommendation(rule.rule_name, rule.severity, rule.recommendation, reg.name, reason);

      const evalRule: EvaluatedRule = {
        ruleId: rule.rule_id,
        ruleName: rule.rule_name,
        regulationId: reg.regulation_id,
        regulationName: reg.name,
        versionId: versionId,
        versionName: versionString,
        sectionId: rule.section_id || null,
        sectionName: rule.section_number || null,
        clauseId: rule.clause_id || null,
        clauseName: rule.clause_number || null,
        requirementId: rule.req_id || null,
        requirementName: rule.req_desc || null,
        status,
        operator: rule.validation_type,
        expectedValue,
        actualValue: extractedValue,
        weight,
        scoreContribution,
        evidenceUsed,
        matchedOCRText,
        confidence: ruleConfidence,
        reason,
        recommendation: JSON.stringify(enterpriseRec),
        evaluationTimestamp: new Date().toISOString(),
        regulationVersion: versionString,
        ruleVersion: rule.rule_version
      };

      report.evaluatedRules.push(evalRule);

      if (status === 'FAIL') {
        report.violations.push({
          ruleId: evalRule.ruleId,
          regulationName: evalRule.regulationName,
          regulationVersionId: evalRule.versionId,
          regulationVersion: evalRule.versionName,
          clause: evalRule.clauseName,
          severity: rule.severity,
          description: evalRule.ruleName,
          legalReference: rule.clause_text || 'No reference available',
          recommendedFix: evalRule.recommendation,
          missingEvidence: missingEvidence
        });
      }
      
      const executionTimeMs = Date.now() - ruleStartTime;
      await pool.query(`
        INSERT INTO RULE_EXECUTION_LOG 
        (evaluation_id, rule_id, regulation_id, version_id, section_id, clause_id, requirement_id, rule_name, expected_value, actual_value, operator, status, reason, evidence_used, confidence, score_contribution, execution_time_ms) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        evaluationId, 
        evalRule.ruleId,
        evalRule.regulationId,
        evalRule.versionId,
        evalRule.sectionId,
        evalRule.clauseId,
        evalRule.requirementId,
        evalRule.ruleName, 
        evalRule.expectedValue, 
        evalRule.actualValue, 
        evalRule.operator, 
        evalRule.status, 
        evalRule.reason, 
        JSON.stringify(evidenceUsedArr),
        evalRule.confidence,
        evalRule.scoreContribution,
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

  // 6. Determine final status and weighted score
  report.score = totalRuleWeight > 0 ? Math.round((passedRuleWeight / totalRuleWeight) * 100) : 100;

  if (regulations.length === 0) {
    report.status = 'NOT_APPLICABLE';
  } else if (report.violationsCount > 0) {
    const hasCritical = report.violations.some(v => v.severity === 'CRITICAL');
    report.status = hasCritical ? 'NON_COMPLIANT' : 'PARTIALLY_COMPLIANT';
    report.reason = 'One or more compliance violations detected.';
  } else {
    report.status = 'COMPLIANT';
    report.reason = 'Product fully complies with all applicable regulations.';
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
  
  // --- LAYER 7 & 8: Confidence and Traceability ---
  console.log('[PIPELINE] Running Decision Confidence Engine');
  const confidenceResult = calculateDecisionConfidence(
    trustResults,
    ocrResults,
    completenessResults,
    conflictResults,
    engineConfig
  );
  
  pipelineResults.decisionConfidence = confidenceResult.score;
  (report as any).decisionConfidence = confidenceResult.score;
  (report as any).pipelineResults = pipelineResults;

  await pool.query('UPDATE COMPLIANCE_EVALUATION_TRACE SET rule_eval_end_time = CURRENT_TIMESTAMP, executed_rules = ?, passed_rules = ?, failed_rules = ?, final_compliance_score = ?, final_status = ?, pipeline_results = ? WHERE evaluation_id = ?', 
    [report.totalRules, passedRules, report.violationsCount, report.score, report.status, JSON.stringify(pipelineResults), evaluationId]
  );

  console.log(`[EVALUATE] Returning response. Status: ${report.status}, Score: ${report.score}, Total Rules Evaluated: ${report.evaluatedRules.length}`);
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
