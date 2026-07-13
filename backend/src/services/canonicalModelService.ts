import mysql from 'mysql2/promise';

export async function normalizeToCanonicalModel(connection: mysql.Connection | mysql.Pool, domainId: number, rawOcrData: any, userInputs: any) {
  const [mappings] = await connection.query<mysql.RowDataPacket[]>(
    'SELECT alias_name, canonical_field FROM RKMS_Canonical_Alias WHERE domain_id = ?', 
    [domainId]
  );
  
  const canonicalModel: Record<string, any> = { ...userInputs };
  const matchedRawKeys = new Set<string>();

  // Map OCR fields based on DB mapping
  for (const mapping of mappings) {
    const aliasLower = mapping.alias_name.toLowerCase();
    const canonicalField = mapping.canonical_field;
    
    // Search rawOcrData keys for this alias
    for (const [rawKey, fieldData] of Object.entries(rawOcrData)) {
       const lowerKey = rawKey.toLowerCase();
       const obj = fieldData as { value: any, confidence: number, documentId: number | null };
       
       if (lowerKey === aliasLower || lowerKey.includes(aliasLower)) {
          matchedRawKeys.add(rawKey);
          if (!canonicalModel[canonicalField]) {
             canonicalModel[canonicalField] = obj.value;
             
             // Log the mapping trace if documentId exists (i.e. from OCR, not manual)
             if (obj.documentId) {
                await connection.query(
                   `INSERT INTO OCR_EVALUATION_TRACE 
                   (document_id, raw_ocr_json, detected_key, matched_alias, canonical_field, confidence, status, reason)
                   VALUES (?, ?, ?, ?, ?, ?, 'ACCEPTED', 'Successfully mapped to canonical field')`,
                   [obj.documentId, JSON.stringify({[rawKey]: obj.value}), rawKey, mapping.alias_name, canonicalField, obj.confidence]
                );
             }
          }
       }
    }
  }

  // Log IGNORED fields — OCR keys that did not match any canonical alias
  for (const [rawKey, fieldData] of Object.entries(rawOcrData)) {
    if (!matchedRawKeys.has(rawKey)) {
      const obj = fieldData as { value: any, confidence: number, documentId: number | null };
      if (obj.documentId) {
        await connection.query(
          `INSERT INTO OCR_EVALUATION_TRACE 
          (document_id, raw_ocr_json, detected_key, canonical_field, confidence, status, reason)
          VALUES (?, ?, ?, NULL, ?, 'IGNORED', 'No canonical alias matched this OCR key')`,
          [obj.documentId, JSON.stringify({[rawKey]: obj.value}), rawKey, obj.confidence]
        );
      }
    }
  }

  // Inject any missing canonical fields as null for easy conditional checks
  for (const mapping of mappings) {
    if (canonicalModel[mapping.canonical_field] === undefined) {
       canonicalModel[mapping.canonical_field] = null;
    }
  }

  return canonicalModel;
}
