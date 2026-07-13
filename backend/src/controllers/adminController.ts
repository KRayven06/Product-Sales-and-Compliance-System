import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';

// --- Browsing APIs ---

export const getAuthorities = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const [authorities] = await pool.query('SELECT * FROM RKMS_Authority');
  res.json({ success: true, data: authorities });
});

export const getRegulations = asyncHandler(async (req: Request, res: Response) => {
  const { domainId, regionId, authorityId } = req.query;
  const pool = getDb();
  
  let query = `
    SELECT r.*, a.name as authority_name, d.name as domain_name, reg.region_name
    FROM RKMS_Regulation r
    LEFT JOIN RKMS_Authority a ON r.authority_id = a.authority_id
    JOIN RKMS_Domain d ON r.domain_id = d.domain_id
    JOIN Region reg ON r.region_id = reg.region_id
    WHERE 1=1
  `;
  const params: any[] = [];
  
  if (domainId) { query += ' AND r.domain_id = ?'; params.push(domainId); }
  if (regionId) { query += ' AND r.region_id = ?'; params.push(regionId); }
  if (authorityId) { query += ' AND r.authority_id = ?'; params.push(authorityId); }
  
  const [regulations] = await pool.query(query, params);
  res.json({ success: true, data: regulations });
});

export const getRegulationVersions = asyncHandler(async (req: Request, res: Response) => {
  const { regulationId } = req.params;
  const pool = getDb();
  const [versions] = await pool.query('SELECT * FROM RKMS_Regulation_Version WHERE regulation_id = ?', [regulationId]);
  res.json({ success: true, data: versions });
});

export const getRegulationHierarchy = asyncHandler(async (req: Request, res: Response) => {
  // Returns sections, clauses, requirements, rules, and evidence for a version
  const { versionId } = req.params;
  const pool = getDb();
  
  const [sections] = await pool.query('SELECT * FROM RKMS_Section WHERE version_id = ?', [versionId]);
  const [clauses] = await pool.query('SELECT * FROM RKMS_Clause WHERE section_id IN (SELECT section_id FROM RKMS_Section WHERE version_id = ?)', [versionId]);
  const [requirements] = await pool.query('SELECT * FROM RKMS_Requirement WHERE clause_id IN (SELECT clause_id FROM RKMS_Clause WHERE section_id IN (SELECT section_id FROM RKMS_Section WHERE version_id = ?))', [versionId]);
  const [rules] = await pool.query('SELECT * FROM RKMS_Rule WHERE req_id IN (SELECT req_id FROM RKMS_Requirement WHERE clause_id IN (SELECT clause_id FROM RKMS_Clause WHERE section_id IN (SELECT section_id FROM RKMS_Section WHERE version_id = ?)))', [versionId]);
  const [evidence] = await pool.query('SELECT re.*, dt.name as document_name FROM RKMS_Rule_Evidence re JOIN DOCUMENT_TYPE dt ON re.type_id = dt.type_id WHERE rule_id IN (SELECT rule_id FROM RKMS_Rule WHERE req_id IN (SELECT req_id FROM RKMS_Requirement WHERE clause_id IN (SELECT clause_id FROM RKMS_Clause WHERE section_id IN (SELECT section_id FROM RKMS_Section WHERE version_id = ?))))', [versionId]);
  
  res.json({ success: true, data: { sections, clauses, requirements, rules, evidence } });
});

// --- Administration Actions ---

export const setRegulationVersionStatus = asyncHandler(async (req: Request, res: Response) => {
  const { versionId } = req.params;
  const { status } = req.body; // 'ACTIVE', 'DEPRECATED', 'SUPERSEDED'
  
  const validStatuses = ['DRAFT', 'ACTIVE', 'DEPRECATED', 'SUPERSEDED'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ success: false, error: 'Invalid status' });
    return;
  }
  
  const pool = getDb();
  await pool.query('UPDATE RKMS_Regulation_Version SET status = ? WHERE version_id = ?', [status, versionId]);
  
  res.json({ success: true, message: `Regulation version status updated to ${status}` });
});
