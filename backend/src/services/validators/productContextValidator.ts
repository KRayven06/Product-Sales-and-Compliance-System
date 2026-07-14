import mysql from 'mysql2/promise';

export interface ContextValidationResult {
  status: 'PASS' | 'WARNING' | 'FAIL';
  reason: string;
  invalidDocuments: string[];
}

export async function validateProductContext(
  pool: mysql.Pool,
  domainId: number,
  regionId: number,
  documents: any[]
): Promise<ContextValidationResult> {
  const result: ContextValidationResult = {
    status: 'PASS',
    reason: 'All documents are applicable to this product context.',
    invalidDocuments: []
  };

  if (!documents || documents.length === 0) {
    return result; // No docs to validate context against
  }

  // Fetch valid document types for this domain
  const [validDocRows] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT dt.name, dt.region_id
    FROM DOCUMENT_TYPE dt
    JOIN RKMS_Domain_Document_Type rddt ON dt.type_id = rddt.type_id
    WHERE rddt.domain_id = ?
  `, [domainId]);

  const validDocTypes = validDocRows.map(r => r.name);
  const regionSpecificDocTypes = validDocRows.filter(r => r.region_id !== null && r.region_id !== 1);

  for (const doc of documents) {
    // 1. Validate Domain applicability
    if (!validDocTypes.includes(doc.document_type)) {
      result.status = 'FAIL';
      result.invalidDocuments.push(doc.document_type);
      continue;
    }

    // 2. Validate Region applicability
    const docMeta = regionSpecificDocTypes.find(r => r.name === doc.document_type);
    if (docMeta && docMeta.region_id !== regionId && docMeta.region_id !== 1) {
      result.status = 'FAIL';
      result.invalidDocuments.push(doc.document_type);
    }
  }

  if (result.invalidDocuments.length > 0) {
    result.reason = `The following documents are not applicable to this product context: ${result.invalidDocuments.join(', ')}`;
  }

  return result;
}
