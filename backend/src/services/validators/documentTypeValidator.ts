export interface DocumentTypeValidationResult {
  status: 'PASS' | 'WARNING' | 'FAIL';
  documentId: number;
  documentType: string;
  reason: string;
}

export function validateDocumentTypeCharacteristics(documents: any[]): DocumentTypeValidationResult[] {
  const results: DocumentTypeValidationResult[] = [];

  for (const doc of documents) {
    if (!doc.extractedText) continue;

    const textLower = doc.extractedText.toLowerCase();
    let isMismatch = false;
    let reason = '';

    // Document Intelligence: Content Mismatch Detection
    if (doc.document_type === 'Privacy Policy') {
      if (!textLower.includes('privacy') && !textLower.includes('policy') && !textLower.includes('data')) {
        isMismatch = true;
        reason = `Document content does not contain typical Privacy Policy keywords. Uploaded document may be an invoice or random screenshot.`;
      }
    } else if (doc.document_type === 'ISO 27001 Certificate') {
      if (!textLower.includes('iso') && !textLower.includes('27001') && !textLower.includes('certificate')) {
        isMismatch = true;
        reason = `Document content does not contain typical ISO 27001 keywords. Uploaded document may be an incorrect file.`;
      }
    } else if (doc.document_type === 'HIPAA BAA') {
      if (!textLower.includes('hipaa') && !textLower.includes('business associate')) {
        isMismatch = true;
        reason = `Document content does not contain typical HIPAA BAA keywords.`;
      }
    }

    // Invoice detection explicitly mentioned by user
    if (textLower.includes('invoice number') || textLower.includes('amount due') || textLower.includes('gst')) {
       if (doc.document_type !== 'Invoice') { // Assuming Invoice is not a valid compliance doc
         isMismatch = true;
         reason = `Document appears to be an Invoice, but was uploaded as '${doc.document_type}'.`;
       }
    }

    if (isMismatch) {
      results.push({
        status: 'FAIL',
        documentId: doc.document_id,
        documentType: doc.document_type,
        reason
      });
    } else {
      results.push({
        status: 'PASS',
        documentId: doc.document_id,
        documentType: doc.document_type,
        reason: 'Document characteristics match expected type.'
      });
    }
  }

  return results;
}
