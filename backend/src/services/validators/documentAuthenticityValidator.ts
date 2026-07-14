import { Pool } from 'mysql2/promise';

export interface DetectionSummary {
  markerName: string;
  bonus: number;
  detected: boolean;
}

export interface AuthenticityResult {
  documentId: number;
  documentType: string;
  authenticityScore: number;
  trustBonusEarned: number;
  detectedSignals: string[];
  missingSignals: string[];
  detectionSummary: DetectionSummary[];
}

export async function validateDocumentAuthenticity(
  pool: Pool, 
  documents: any[], 
  canonicalResults: any
): Promise<AuthenticityResult[]> {
  const results: AuthenticityResult[] = [];

  for (const doc of documents) {
    if (doc.status === 'FAILED' || doc.ocr_status === 'FAILED' || !doc.document_type) {
      results.push({
        documentId: doc.document_id,
        documentType: doc.document_type || 'UNKNOWN',
        authenticityScore: 0,
        trustBonusEarned: 0,
        detectedSignals: [],
        missingSignals: [],
        detectionSummary: []
      });
      continue;
    }

    const text = (doc.extractedText || '').toLowerCase();
    
    // Fetch signals for this doc type
    const [signalRows] = await pool.query(`
      SELECT m.marker_name, s.trust_bonus, s.detection_method, s.detection_pattern
      FROM RKMS_DOCUMENT_AUTHENTICITY_SIGNAL s
      JOIN RKMS_AUTHENTICITY_MARKER m ON s.marker_id = m.marker_id
      JOIN DOCUMENT_TYPE dt ON s.type_id = dt.type_id
      WHERE dt.name = ?
    `, [doc.document_type]);

    let trustBonusEarned = 0;
    let maxPossibleBonus = 0;
    const detectedSignals: string[] = [];
    const missingSignals: string[] = [];
    const detectionSummary: DetectionSummary[] = [];

    for (const signal of signalRows as any[]) {
      const markerName = signal.marker_name;
      const bonus = signal.trust_bonus;
      const method = signal.detection_method;
      const pattern = signal.detection_pattern;
      maxPossibleBonus += bonus;

      let detected = false;
      if (method === 'KEYWORD') {
         detected = text.includes((pattern || markerName).toLowerCase());
      } else if (method === 'REGEX') {
         try {
           const regex = new RegExp(pattern, 'i');
           detected = regex.test(text);
         } catch(e) { console.error('Regex error', e); }
      } else if (method === 'CANONICAL_FIELD') {
         detected = false; // Needs deeper integration with canonicalModel
      } else if (method === 'OCR_PATTERN') {
         detected = false; // Placeholder for complex OCR spatial checks
      }

      if (detected) {
         trustBonusEarned += bonus;
         detectedSignals.push(markerName);
      } else {
         missingSignals.push(markerName);
      }
      
      detectionSummary.push({
         markerName,
         bonus,
         detected
      });
    }

    // Calculate score (0-100) based on earned vs possible. 
    let authenticityScore = 100; // Baseline if no signals are configured
    if (maxPossibleBonus > 0) {
       authenticityScore = Math.min(100, Math.round((trustBonusEarned / maxPossibleBonus) * 100));
    }

    results.push({
      documentId: doc.document_id,
      documentType: doc.document_type,
      authenticityScore,
      trustBonusEarned,
      detectedSignals,
      missingSignals,
      detectionSummary
    });
  }

  return results;
}
