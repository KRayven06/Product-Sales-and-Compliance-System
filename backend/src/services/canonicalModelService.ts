import mysql from 'mysql2/promise';

export async function normalizeToCanonicalModel(connection: mysql.Connection | mysql.Pool, domainId: number, rawOcrData: any, userInputs: any) {
  const [mappings] = await connection.query<mysql.RowDataPacket[]>(
    'SELECT raw_textract_key, canonical_field FROM Canonical_Field_Mapping WHERE domain_id = ?', 
    [domainId]
  );
  
  const canonicalModel: Record<string, any> = { ...userInputs };

  // Map OCR fields based on DB mapping
  for (const mapping of mappings) {
    if (rawOcrData[mapping.raw_textract_key] !== undefined) {
      canonicalModel[mapping.canonical_field] = rawOcrData[mapping.raw_textract_key];
    }
  }

  // Inject any missing keys as null for easy conditional checks
  for (const mapping of mappings) {
    if (canonicalModel[mapping.canonical_field] === undefined) {
       canonicalModel[mapping.canonical_field] = null;
    }
  }

  return canonicalModel;
}
