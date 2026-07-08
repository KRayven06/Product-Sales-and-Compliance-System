import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';

export const getRegions = asyncHandler(async (_req: Request, res: Response) => {
  const pool = getDb();
  const [rows] = await pool.query('SELECT * FROM Region ORDER BY region_name ASC');
  res.json({ success: true, data: rows });
});
