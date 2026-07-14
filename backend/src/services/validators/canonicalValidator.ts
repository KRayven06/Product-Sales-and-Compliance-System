export interface CanonicalValidationResult {
  status: 'PASS' | 'WARNING' | 'FAIL';
  reason: string;
  conflicts: string[];
}

export function validateCanonicalExtraction(canonicalFields: Record<string, any>): CanonicalValidationResult {
  const result: CanonicalValidationResult = {
    status: 'PASS',
    reason: 'Canonical fields are internally consistent.',
    conflicts: []
  };

  if (!canonicalFields || Object.keys(canonicalFields).length === 0) {
    return result;
  }

  // Example internal consistency check: If Effective Date is present, it shouldn't be in the future (unless it's a draft)
  const effectiveDate = canonicalFields['effectiveDate'] || canonicalFields['Effective Date'];
  const expiryDate = canonicalFields['expiryDate'] || canonicalFields['Expiry Date'];

  if (effectiveDate && expiryDate) {
    const eff = new Date(String(effectiveDate).trim());
    const exp = new Date(String(expiryDate).trim());
    
    if (!isNaN(eff.getTime()) && !isNaN(exp.getTime())) {
      if (eff > exp) {
        result.status = 'FAIL';
        result.conflicts.push('Effective Date is after Expiry Date');
        result.reason = 'Canonical fields contain logical conflicts.';
      }
    }
  }

  return result;
}
