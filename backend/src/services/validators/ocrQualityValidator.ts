export interface OcrValidationResult {
  status: 'PASS' | 'WARNING' | 'FAIL';
  documentId: number;
  documentType: string;
  reason: string;
  confidence: number;
}

export function validateOcrQuality(documents: any[]): OcrValidationResult[] {
  const results: OcrValidationResult[] = [];

  for (const doc of documents) {
    if (doc.status === 'FAILED' || doc.ocr_status === 'FAILED') {
      results.push({
        status: 'FAIL',
        documentId: doc.document_id,
        documentType: doc.document_type,
        reason: 'OCR Processing failed at infrastructure layer.',
        confidence: 0
      });
      continue;
    }

    const text = doc.extractedText || '';
    const wordCount = text.split(/\\s+/).filter((w: string) => w.length > 0).length;
    const confidence = doc.averageConfidence || 0;

    if (wordCount < 10) {
      results.push({
        status: 'WARNING',
        documentId: doc.document_id,
        documentType: doc.document_type,
        reason: 'Insufficient text extracted. Uploaded document may be an image without readable text or a random screenshot.',
        confidence
      });
    } else if (confidence < 60) {
      results.push({
        status: 'WARNING',
        documentId: doc.document_id,
        documentType: doc.document_type,
        reason: `Extracted text has very low confidence (${confidence.toFixed(1)}%). Document may be blurry or corrupted.`,
        confidence
      });
    } else {
      results.push({
        status: 'PASS',
        documentId: doc.document_id,
        documentType: doc.document_type,
        reason: 'OCR quality meets minimum thresholds.',
        confidence
      });
    }
  }

  return results;
}
