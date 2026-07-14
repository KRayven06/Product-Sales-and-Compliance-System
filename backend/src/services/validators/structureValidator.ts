export interface StructureValidationResult {
  status: 'PASS' | 'WARNING' | 'FAIL';
  documentId: number;
  missingSections: string[];
  reason: string;
}

const expectedStructures: Record<string, string[]> = {
  'Privacy Policy': ['privacy', 'collection', 'consent', 'retention', 'security', 'contact'],
  'DPDP Privacy Policy': ['privacy', 'fiduciary', 'consent', 'grievance', 'security', 'board'],
  'CCPA Privacy Policy': ['california', 'opt-out', 'sale', 'collection', 'rights'],
  'FSMA Food Safety Plan': ['hazard', 'preventive', 'monitoring', 'corrective', 'verification']
};

export function validateDocumentStructure(documents: any[]): StructureValidationResult[] {
  const results: StructureValidationResult[] = [];

  for (const doc of documents) {
    if (!doc.extractedText) continue;

    const textLower = doc.extractedText.toLowerCase();
    const expectedSections = expectedStructures[doc.document_type];

    if (!expectedSections) {
      results.push({
        status: 'PASS',
        documentId: doc.document_id,
        missingSections: [],
        reason: 'No structural requirements defined for this document type.'
      });
      continue;
    }

    const missingSections = expectedSections.filter(section => !textLower.includes(section));

    if (missingSections.length === 0) {
      results.push({
        status: 'PASS',
        documentId: doc.document_id,
        missingSections: [],
        reason: 'All expected structural sections are present.'
      });
    } else {
      let status: 'WARNING' | 'FAIL' = 'WARNING';
      let reason = '';

      if (missingSections.length > 2) {
        status = 'FAIL';
        reason = `Document lacks majority of expected structural sections (${missingSections.join(', ')}).`;
      } else {
        reason = `Document is missing some expected structural sections: ${missingSections.join(', ')}.`;
      }

      results.push({
        status,
        documentId: doc.document_id,
        missingSections,
        reason
      });
    }
  }

  return results;
}
