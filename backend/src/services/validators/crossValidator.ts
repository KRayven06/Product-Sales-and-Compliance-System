export interface CrossValidationResult {
  status: 'PASS' | 'WARNING' | 'FAIL';
  mismatches: string[];
  reason: string;
}

export function validateCrossContext(
  productRow: any,
  regionName: string,
  domainName: string,
  canonicalFields: Record<string, any>,
  documents: any[]
): CrossValidationResult {
  const result: CrossValidationResult = {
    status: 'PASS',
    mismatches: [],
    reason: 'All cross-validation checks passed.'
  };

  const regionLower = regionName.toLowerCase();
  const domainLower = domainName.toLowerCase();
  
  for (const doc of documents) {
    if (!doc.extractedText) continue;
    const textLower = doc.extractedText.toLowerCase();

    // 1. Region Mismatch
    if (regionLower === 'india' && (textLower.includes('california') || textLower.includes('ccpa'))) {
       result.mismatches.push('Region mismatch: India product uploaded with California/CCPA document.');
    }
    if (regionLower === 'usa' && (textLower.includes('gdpr') || textLower.includes('dpdp'))) {
       result.mismatches.push('Region mismatch: USA product uploaded with GDPR/DPDP document.');
    }

    // 2. Domain Mismatch
    if (domainLower === 'healthcare' && textLower.includes('saas platform')) {
       result.mismatches.push('Category mismatch: Healthcare product uploaded with SaaS document.');
    }
  }

  // 3. Version Mismatch (if product has a version field extended data vs canonical)
  const extData = typeof productRow.extended_compliance_data === 'string' 
    ? JSON.parse(productRow.extended_compliance_data || '{}') 
    : (productRow.extended_compliance_data || {});
  
  if (extData.version && canonicalFields['version'] && extData.version !== canonicalFields['version']) {
     result.mismatches.push(`Version mismatch: Product is v${extData.version}, but Document is v${canonicalFields['version']}.`);
  }

  if (result.mismatches.length > 0) {
    result.status = 'FAIL';
    result.reason = `Cross-validation failed with ${result.mismatches.length} mismatches.`;
  }

  return result;
}
