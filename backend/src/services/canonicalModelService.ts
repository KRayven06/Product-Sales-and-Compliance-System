import mysql from 'mysql2/promise';

export async function normalizeToCanonicalModel(connection: mysql.Connection | mysql.Pool, domainId: number, rawOcrData: any, userInputs: any) {
  const [mappings] = await connection.query<mysql.RowDataPacket[]>(
    'SELECT alias_name, canonical_field FROM RKMS_Canonical_Alias WHERE domain_id = ?', 
    [domainId]
  );
  
  const canonicalModel: Record<string, any> = { ...userInputs };

  // Map OCR fields based on DB mapping
  for (const mapping of mappings) {
    const aliasLower = mapping.alias_name.toLowerCase();
    const canonicalField = mapping.canonical_field;
    
    // Search rawOcrData keys for this alias
    for (const [rawKey, rawValue] of Object.entries(rawOcrData)) {
       const lowerKey = rawKey.toLowerCase();
       if (lowerKey === aliasLower || lowerKey.includes(aliasLower)) {
          if (!canonicalModel[canonicalField]) {
             canonicalModel[canonicalField] = rawValue;
          }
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
