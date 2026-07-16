import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';
import { extractDocument, getExtractedJson } from '../services/textractService';

export const getDocumentMetadata = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const { id } = req.params;

  const [docRows] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT * FROM Document WHERE document_id = ?`, [id]
  );

  if (docRows.length === 0) {
    res.status(404);
    throw new Error('Document not found');
  }

  const [jobRows] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT * FROM OCR_JOB WHERE document_id = ? ORDER BY created_at DESC`, [id]
  );

  res.json({
    success: true,
    data: {
      document: docRows[0],
      jobs: jobRows
    }
  });
});

export const getDocumentJson = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const { id } = req.params;

  const [docRows] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT raw_ocr_s3_key FROM Document WHERE document_id = ?`, [id]
  );

  if (docRows.length === 0) {
    res.status(404);
    throw new Error('Document not found');
  }

  const s3Key = docRows[0].raw_ocr_s3_key;
  if (!s3Key) {
    res.status(404);
    throw new Error('JSON output not found in S3 or OCR not completed.');
  }

  try {
    const json = await getExtractedJson(s3Key);
    res.json({ success: true, data: json });
  } catch (err: any) {
    res.status(500);
    throw new Error(`Failed to fetch JSON from S3: ${err.message}`);
  }
});

export const extractDocumentManual = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const { id } = req.params;
  
  const result = await extractDocument(pool, parseInt(id as string, 10));
  
  res.json(result);
});
