import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import { CaseWorkflowService } from '../services/caseWorkflowService';
import mysql from 'mysql2/promise';

export const getCases = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const [cases] = await pool.query(`
    SELECT c.*, p.product_name, u.username as owner_name, r.name as regulation_name
    FROM COMPLIANCE_CASE c
    JOIN Product p ON c.product_id = p.product_id
    JOIN RKMS_Regulation_Version rv ON c.regulation_version_id = rv.version_id
    JOIN RKMS_Regulation r ON rv.regulation_id = r.regulation_id
    LEFT JOIN Users u ON c.owner_id = u.user_id
    ORDER BY c.created_at DESC
  `);
  res.json({ success: true, data: cases });
});

export const getCaseById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const pool = getDb();
  
  const [caseRows] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT c.*, p.product_name, u.username as owner_name 
    FROM COMPLIANCE_CASE c
    JOIN Product p ON c.product_id = p.product_id
    LEFT JOIN Users u ON c.owner_id = u.user_id
    WHERE c.case_id = ?
  `, [id]);
  
  if (caseRows.length === 0) {
    res.status(404).json({ success: false, message: 'Case not found' });
    return;
  }
  
  const [history] = await pool.query('SELECT * FROM COMPLIANCE_CASE_HISTORY WHERE case_id = ? ORDER BY timestamp DESC', [id]);
  const [comments] = await pool.query('SELECT * FROM COMPLIANCE_CASE_COMMENT WHERE case_id = ? ORDER BY created_at ASC', [id]);
  
  res.json({ 
    success: true, 
    data: { 
      ...caseRows[0], 
      history, 
      comments 
    } 
  });
});

export const updateCaseStatus = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, reason } = req.body;
  
  // Hardcoded for now until auth is fully piped through
  const userId = 1; 
  
  await CaseWorkflowService.updateStatus(parseInt(id as string, 10), status, userId, reason || 'Status updated via API');
  res.json({ success: true, message: 'Case status updated successfully' });
});

export const assignCaseOwner = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { ownerId } = req.body;
  
  const userId = 1;
  
  await CaseWorkflowService.assignOwner(parseInt(id as string, 10), ownerId, userId);
  res.json({ success: true, message: 'Case assigned successfully' });
});

export const addComment = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { message } = req.body;
  const userId = 1; 

  const pool = getDb();
  await pool.query('INSERT INTO COMPLIANCE_CASE_COMMENT (case_id, user_id, message) VALUES (?, ?, ?)', [id, userId, message]);
  
  res.json({ success: true, message: 'Comment added' });
});
