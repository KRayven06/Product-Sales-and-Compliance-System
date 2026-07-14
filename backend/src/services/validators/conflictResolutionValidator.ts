import { EvidenceTrustResult } from './evidenceTrustEngine';

export interface ConflictResolutionResult {
  hasConflicts: boolean;
  resolvedFields: Record<string, any>;
  conflicts: Array<{
    field: string;
    values: any[];
    resolvedValue: any;
    resolutionReason: string;
    needsManualReview: boolean;
  }>;
}

export function resolveEvidenceConflicts(
  canonicalExtractionResults: any[],
  trustScores: EvidenceTrustResult[]
): ConflictResolutionResult {
  const result: ConflictResolutionResult = {
    hasConflicts: false,
    resolvedFields: {},
    conflicts: []
  };

  // Map fields to all proposed values and the trust score of the document that proposed it
  const fieldProposals: Record<string, Array<{ value: any, docId: number, trust: number }>> = {};

  for (const extraction of canonicalExtractionResults) {
    const docId = extraction.documentId;
    const trustObj = trustScores.find(t => t.documentId === docId);
    const trust = trustObj ? trustObj.overallTrustScore : 0;

    for (const [key, value] of Object.entries(extraction.fields || {})) {
      if (value === null || value === undefined || value === '') continue;

      if (!fieldProposals[key]) {
        fieldProposals[key] = [];
      }
      fieldProposals[key].push({ value, docId, trust });
    }
  }

  // Resolve conflicts
  for (const [field, proposals] of Object.entries(fieldProposals)) {
    if (proposals.length === 1) {
      result.resolvedFields[field] = proposals[0].value;
      continue;
    }

    // Check if all proposals are actually the same value
    const uniqueValues = Array.from(new Set(proposals.map(p => String(p.value).trim().toLowerCase())));
    
    if (uniqueValues.length === 1) {
      // No actual conflict, just redundant evidence
      result.resolvedFields[field] = proposals[0].value;
      continue;
    }

    // True conflict detected
    result.hasConflicts = true;
    
    // Sort proposals by trust score descending
    proposals.sort((a, b) => b.trust - a.trust);
    
    const highestTrust = proposals[0].trust;
    const secondHighestTrust = proposals[1].trust;
    
    let resolvedValue = null;
    let resolutionReason = '';
    let needsManualReview = false;

    // If there is a clear winner (e.g. trust score is significantly higher, > 10 points diff)
    if (highestTrust > secondHighestTrust + 10) {
      resolvedValue = proposals[0].value;
      resolutionReason = `Resolved using Doc ID ${proposals[0].docId} due to significantly higher trust score (${highestTrust} vs ${secondHighestTrust}).`;
    } else {
      // Tie or too close to call
      resolvedValue = proposals[0].value; // Default to highest anyway but flag it
      resolutionReason = `Ambiguous conflict. Trust scores too close (${highestTrust} vs ${secondHighestTrust}). Requires manual review.`;
      needsManualReview = true;
    }

    result.resolvedFields[field] = resolvedValue;
    result.conflicts.push({
      field,
      values: proposals.map(p => p.value),
      resolvedValue,
      resolutionReason,
      needsManualReview
    });
  }

  return result;
}
