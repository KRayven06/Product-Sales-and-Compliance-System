import { OcrValidationResult } from './ocrQualityValidator';
import { AuthenticityResult } from './documentAuthenticityValidator';
import { StructureValidationResult } from './structureValidator';

export interface EvidenceTrustResult {
  documentId: number;
  documentType: string;
  ocrScore: number;
  authenticityScore: number;
  metadataScore: number;
  structureScore: number;
  overallTrustScore: number;
}

export function calculateEvidenceTrust(
  documents: any[],
  ocrResults: OcrValidationResult[],
  authenticityResults: AuthenticityResult[],
  structureResults: StructureValidationResult[]
): EvidenceTrustResult[] {
  const results: EvidenceTrustResult[] = [];

  for (const doc of documents) {
    // 1. OCR Score
    const ocr = ocrResults.find(r => r.documentId === doc.document_id);
    const ocrScore = ocr ? (ocr.status === 'PASS' ? 100 : ocr.status === 'WARNING' ? 60 : 0) : 0;

    // 2. Authenticity Score
    const auth = authenticityResults.find(r => r.documentId === doc.document_id);
    const authenticityScore = auth ? auth.authenticityScore : 0;

    // 3. Metadata Score (Checking if original_filename, size, mimetype are well formed)
    let metadataScore = 100;
    if (!doc.original_filename) metadataScore -= 30;
    if (!doc.mime_type) metadataScore -= 20;
    if (!doc.file_size) metadataScore -= 20;
    metadataScore = Math.max(0, metadataScore);

    // 4. Structure Score
    const struct = structureResults.find(r => r.documentId === doc.document_id);
    const structureScore = struct ? (struct.status === 'PASS' ? 100 : struct.status === 'WARNING' ? 70 : 30) : 0;

    // Weighting: OCR (35%), Structure (25%), Authenticity (20%), Metadata (20%)
    const overallTrustScore = (ocrScore * 0.35) + (structureScore * 0.25) + (authenticityScore * 0.20) + (metadataScore * 0.20);

    results.push({
      documentId: doc.document_id,
      documentType: doc.document_type,
      ocrScore,
      authenticityScore,
      metadataScore,
      structureScore,
      overallTrustScore: Math.round(overallTrustScore)
    });
  }

  return results;
}
