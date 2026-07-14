export interface DuplicateResolutionResult {
  documentId: number;
  isDuplicate: boolean;
  ignored: boolean;
  duplicateOfId?: number;
  reason?: string;
}

export function resolveDuplicateEvidence(documents: any[]): DuplicateResolutionResult[] {
  const results: DuplicateResolutionResult[] = [];
  
  // Group by hash
  const hashGroups: Record<string, any[]> = {};
  
  for (const doc of documents) {
    // If no hash, we can't reliably detect identical duplicates, skip
    if (!doc.sha256_hash) {
      results.push({
        documentId: doc.document_id,
        isDuplicate: false,
        ignored: false
      });
      continue;
    }
    
    if (!hashGroups[doc.sha256_hash]) {
      hashGroups[doc.sha256_hash] = [];
    }
    hashGroups[doc.sha256_hash].push(doc);
  }

  // Resolve duplicates
  for (const [hash, group] of Object.entries(hashGroups)) {
    if (group.length === 1) {
      results.push({
        documentId: group[0].document_id,
        isDuplicate: false,
        ignored: false
      });
      continue;
    }
    
    // Sort group by uploaded_at descending (or document_id descending as proxy for newest)
    group.sort((a, b) => b.document_id - a.document_id);
    
    // The first one is the newest, we keep it
    const keptDoc = group[0];
    results.push({
      documentId: keptDoc.document_id,
      isDuplicate: true,
      ignored: false,
      reason: `Kept as the most recent version of duplicate group (Hash: ${hash.substring(0, 8)}...)`
    });
    
    // The rest are ignored
    for (let i = 1; i < group.length; i++) {
      results.push({
        documentId: group[i].document_id,
        isDuplicate: true,
        ignored: true,
        duplicateOfId: keptDoc.document_id,
        reason: `Ignored as duplicate. Newer version exists (Doc ID: ${keptDoc.document_id}).`
      });
    }
  }
  
  return results;
}
