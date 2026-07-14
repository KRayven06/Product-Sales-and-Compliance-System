export interface ConfidenceResult {
  score: number;
  reason: string;
}

export function calculateDecisionConfidence(
  trustResults: any[],
  ocrResults: any[],
  completenessResult: any,
  conflictResult: any,
  engineConfig: Record<string, number>
): ConfidenceResult {
  let score = 100;
  const reasons: string[] = [];

  const LOW_TRUST_THRESHOLD = engineConfig['LOW_TRUST_THRESHOLD'] || 60;
  
  // 1. Evidence Coverage
  if (completenessResult && completenessResult.scorePercentage < 100) {
    score -= (100 - completenessResult.scorePercentage) * 0.5; // Up to 50 points penalty
    reasons.push(`Evidence coverage is incomplete (${completenessResult.scorePercentage}%).`);
  }

  // 2. Evidence Trust
  for (const trust of (trustResults || [])) {
    if (trust.overallTrustScore < LOW_TRUST_THRESHOLD) {
       score -= 20;
       reasons.push(`Poor evidence trust (${trust.overallTrustScore}%) for document ID ${trust.documentId}.`);
    } else if (trust.overallTrustScore < 80) {
       score -= 5;
    }
  }

  // 3. OCR Quality Warnings
  for (const ocr of (ocrResults || [])) {
    if (ocr.status === 'FAIL') {
      score -= 30;
      reasons.push(`Critical OCR failure for document ID ${ocr.documentId}.`);
    }
  }

  // 4. Conflicts
  if (conflictResult && conflictResult.hasConflicts) {
    score -= 15;
    reasons.push(`Data extraction conflicts detected across evidence.`);
  }

  score = Math.max(0, Math.floor(score));

  let summaryReason = '';
  if (score >= 95) {
    summaryReason = 'High decision confidence. Quality evidence and no conflicts.';
  } else if (score >= 80) {
    summaryReason = 'Moderate confidence with minor evidence warnings.';
  } else if (score >= 50) {
    summaryReason = 'Low confidence due to poor evidence trust, missing documents, or extraction failures.';
  } else {
    summaryReason = 'Extremely low confidence. Manual review strongly recommended.';
  }

  return {
    score,
    reason: summaryReason + ' ' + reasons.join(' ')
  };
}
