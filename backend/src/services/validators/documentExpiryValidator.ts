export interface DocumentExpiryResult {
  documentId: number;
  documentType: string;
  status: 'VALID' | 'EXPIRED' | 'NOT_YET_EFFECTIVE' | 'NO_EXPIRY_DATA';
  reason: string;
}

export async function validateDocumentExpiry(pool: any, documents: any[]): Promise<DocumentExpiryResult[]> {
  const results: DocumentExpiryResult[] = [];
  const now = new Date();

  for (const doc of documents) {
    const [metaRows] = await pool.query(
      'SELECT expiry_date, effective_date FROM DOCUMENT_METADATA WHERE document_id = ?',
      [doc.document_id]
    );

    if ((metaRows as any[]).length === 0) {
      results.push({
        documentId: doc.document_id,
        documentType: doc.document_type,
        status: 'NO_EXPIRY_DATA',
        reason: 'Document has no metadata record.'
      });
      continue;
    }

    const meta = (metaRows as any)[0];
    let status: 'VALID' | 'EXPIRED' | 'NOT_YET_EFFECTIVE' | 'NO_EXPIRY_DATA' = 'VALID';
    let reason = 'Document is within its validity period.';

    if (meta.expiry_date) {
      const expiry = new Date(meta.expiry_date);
      if (expiry < now) {
        status = 'EXPIRED';
        reason = `Document expired on ${expiry.toISOString().split('T')[0]}.`;
      }
    }

    if (status === 'VALID' && meta.effective_date) {
      const effective = new Date(meta.effective_date);
      if (effective > now) {
        status = 'NOT_YET_EFFECTIVE';
        reason = `Document is not effective until ${effective.toISOString().split('T')[0]}.`;
      }
    }

    if (!meta.expiry_date && !meta.effective_date) {
      status = 'NO_EXPIRY_DATA';
      reason = 'Document has no explicit expiry or effective dates defined.';
    }

    results.push({
      documentId: doc.document_id,
      documentType: doc.document_type,
      status,
      reason
    });
  }

  return results;
}
