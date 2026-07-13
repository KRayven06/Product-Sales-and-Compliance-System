import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';

export const uploadRegulationPdf = asyncHandler(async (req: Request, res: Response) => {
  // Simulated upload and LLM extraction
  const { domainId, regionId, regulationName, versionString } = req.body;
  const pool = getDb();

  const simulatedExtractedJson = {
    sections: [
      {
        title: "General Provisions",
        number: "1",
        text: "All entities must comply with the primary requirements.",
        clauses: [
          {
            number: "1.1",
            text: "Entities must possess a valid operations certificate.",
            requirements: [
              {
                description: "Operations Certificate is required.",
                rules: [
                  {
                    name: "Missing Operations Certificate",
                    description: "Verify existence of certificate",
                    expected_field: "has_operations_certificate",
                    validation_type: "EXISTS",
                    expected_value: "true",
                    severity: "CRITICAL",
                    weight: 50,
                    recommendation: "Upload valid Operations Certificate.",
                    document_evidence: "Operations Certificate"
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  };

  const [result] = await pool.query<mysql.ResultSetHeader>(
    'INSERT INTO Regulation_Draft (domain_id, region_id, regulation_name, version_string, extracted_json) VALUES (?, ?, ?, ?, ?)',
    [domainId, regionId, regulationName, versionString, JSON.stringify(simulatedExtractedJson)]
  );

  res.json({ success: true, draftId: result.insertId, message: 'Regulation uploaded and extracted successfully (Simulated).' });
});

export const getDrafts = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const [drafts] = await pool.query('SELECT * FROM Regulation_Draft WHERE status = "PENDING"');
  res.json({ success: true, data: drafts });
});

export const approveDraft = asyncHandler(async (req: Request, res: Response) => {
  const { draftId } = req.params;
  const pool = getDb();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [draftRows] = await connection.query<mysql.RowDataPacket[]>('SELECT * FROM Regulation_Draft WHERE draft_id = ?', [draftId]);
    if (draftRows.length === 0) throw new Error("Draft not found");
    const draft = draftRows[0];

    // Create Regulation
    const [regResult] = await connection.query<mysql.ResultSetHeader>(
      'INSERT INTO RKMS_Regulation (name, authority, domain_id, region_id) VALUES (?, ?, ?, ?)',
      [draft.regulation_name, 'System Uploaded', draft.domain_id, draft.region_id]
    );
    const regulationId = regResult.insertId;

    // Create Version
    const [verResult] = await connection.query<mysql.ResultSetHeader>(
      'INSERT INTO RKMS_Regulation_Version (regulation_id, version_string) VALUES (?, ?)',
      [regulationId, draft.version_string]
    );
    const versionId = verResult.insertId;

    const data = typeof draft.extracted_json === 'string' ? JSON.parse(draft.extracted_json) : draft.extracted_json;

    for (const sec of data.sections || []) {
      const [secResult] = await connection.query<mysql.ResultSetHeader>(
        'INSERT INTO RKMS_Section (version_id, section_number, title, raw_text) VALUES (?, ?, ?, ?)',
        [versionId, sec.number, sec.title, sec.text]
      );
      const sectionId = secResult.insertId;

      for (const clause of sec.clauses || []) {
        const [clauseResult] = await connection.query<mysql.ResultSetHeader>(
          'INSERT INTO RKMS_Clause (section_id, clause_number, raw_text) VALUES (?, ?, ?)',
          [sectionId, clause.number, clause.text]
        );
        const clauseId = clauseResult.insertId;

        for (const req of clause.requirements || []) {
          const [reqResult] = await connection.query<mysql.ResultSetHeader>(
            'INSERT INTO RKMS_Requirement (clause_id, description) VALUES (?, ?)',
            [clauseId, req.description]
          );
          const reqId = reqResult.insertId;

          for (const rule of req.rules || []) {
            const [ruleResult] = await connection.query<mysql.ResultSetHeader>(
              'INSERT INTO RKMS_Rule (req_id, rule_name, description, expected_field, validation_type, expected_value, severity, weight, recommendation) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [reqId, rule.name, rule.description, rule.expected_field, rule.validation_type, rule.expected_value, rule.severity, rule.weight, rule.recommendation]
            );
            
            if (rule.document_evidence) {
               await connection.query(
                 'INSERT INTO RKMS_Rule_Evidence (rule_id, document_type_needed) VALUES (?, ?)',
                 [ruleResult.insertId, rule.document_evidence]
               );
            }
          }
        }
      }
    }

    await connection.query('UPDATE Regulation_Draft SET status = "APPROVED" WHERE draft_id = ?', [draftId]);
    await connection.commit();

    res.json({ success: true, message: 'Draft approved and published to RKMS' });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

export const getRuleCoverage = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  
  const [regs] = await pool.query<mysql.RowDataPacket[]>('SELECT count(*) as c FROM RKMS_Regulation');
  const [versions] = await pool.query<mysql.RowDataPacket[]>('SELECT count(*) as c FROM RKMS_Regulation_Version');
  const [clauses] = await pool.query<mysql.RowDataPacket[]>('SELECT count(*) as c FROM RKMS_Clause');
  const [requirements] = await pool.query<mysql.RowDataPacket[]>('SELECT count(*) as c FROM RKMS_Requirement');
  const [rules] = await pool.query<mysql.RowDataPacket[]>('SELECT count(*) as c FROM RKMS_Rule');
  
  const rulesImplemented = rules[0].c;
  const coveragePercent = clauses[0].c > 0 ? Math.min(100, Math.round((rulesImplemented / clauses[0].c) * 100)) : 0;

  res.json({
    success: true,
    data: {
      totalRegulations: regs[0].c,
      totalVersions: versions[0].c,
      totalClauses: clauses[0].c,
      totalRequirements: requirements[0].c,
      totalRules: rules[0].c,
      implementedRules: rulesImplemented,
      unimplementedRules: Math.max(0, clauses[0].c - rulesImplemented),
      coveragePercent
    }
  });
});

