export interface EvidenceCompletenessResult {
  domainId: number;
  requiredCount: number;
  receivedCount: number;
  missingTypes: string[];
  isComplete: boolean;
  scorePercentage: number;
}

export async function validateEvidenceCompleteness(
  pool: any,
  domainId: number,
  documents: any[]
): Promise<EvidenceCompletenessResult> {
  
  // Fetch mandatory document types for this domain
  const [mandatoryTypesRows] = await pool.query(`
    SELECT dt.name, dt.type_id
    FROM RKMS_Domain_Document_Type ddt
    JOIN DOCUMENT_TYPE dt ON ddt.type_id = dt.type_id
    WHERE ddt.domain_id = ? AND ddt.is_mandatory = TRUE
  `, [domainId]);

  const mandatoryTypes = mandatoryTypesRows as any[];
  const requiredCount = mandatoryTypes.length;
  
  let receivedCount = 0;
  const missingTypes: string[] = [];
  
  // Gather document types provided in the upload
  // Filter out FAILED documents
  const providedTypes = new Set(
    documents.filter(d => d.status !== 'FAILED').map(d => d.document_type)
  );

  for (const mt of mandatoryTypes) {
    if (providedTypes.has(mt.name)) {
      receivedCount++;
    } else {
      missingTypes.push(mt.name);
    }
  }

  const scorePercentage = requiredCount === 0 ? 100 : Math.round((receivedCount / requiredCount) * 100);

  return {
    domainId,
    requiredCount,
    receivedCount,
    missingTypes,
    isComplete: missingTypes.length === 0,
    scorePercentage
  };
}
