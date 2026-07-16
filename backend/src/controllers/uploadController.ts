import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import multer from 'multer';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';
import crypto from 'crypto';
import fs from 'fs';

// AWS S3 Configuration (No Textract)
const s3Client = new S3Client({ region: process.env.AWS_REGION || 'us-east-1' });

// Multer memory storage configuration
export const upload = multer({ storage: multer.memoryStorage() });

export const uploadDocument = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ success: false, error: 'No file provided' });
    return;
  }
  
  const docType = req.body.type || req.query.type || 'Unknown Document';
  const bucketName = process.env.AWS_S3_BUCKET_NAME;
  if (!bucketName) {
    res.status(500).json({ success: false, error: 'AWS_S3_BUCKET_NAME is not configured' });
    return;
  }

  const originalFilename = file.originalname;
  const mimeType = file.mimetype;
  const fileSize = file.size;

  const fileExtension = originalFilename.split('.').pop() || '';
  const storedFilename = `${randomUUID()}.${fileExtension}`;
  const s3Key = `compliance-docs/${storedFilename}`;
  const s3Url = `https://${bucketName}.s3.amazonaws.com/${s3Key}`;
  
  // SHA256 Hashing
  const sha256_hash = crypto.createHash('sha256').update(file.buffer).digest('hex');

  const pool = getDb();
  let documentId: number;
  
  try {
    // 1. Create DB row first with UPLOADING status
    const [result] = await pool.query<mysql.ResultSetHeader>(
      `INSERT INTO Document 
        (product_id, document_type, original_filename, stored_filename, mime_type, file_extension, file_size, sha256_hash, s3_bucket, s3_key, s3_url, status) 
       VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UPLOADING')`,
      [docType, originalFilename, storedFilename, mimeType, fileExtension, fileSize, sha256_hash, bucketName, s3Key, s3Url]
    );
    
    documentId = result.insertId;
  } catch (dbError: any) {
    console.error('[Upload] Database Insert Failed:', dbError.message);
    console.error('[Upload] Stack Trace:', dbError.stack);
    try { fs.appendFileSync('error_log.txt', `\n[UPLOAD DB ERROR] ${dbError.stack}\n`); } catch(e){}
    res.status(400).json({ success: false, error: 'Database error while registering document.', details: dbError.message });
    return;
  }

  // 2. Upload to S3
  try {
    await s3Client.send(new PutObjectCommand({
      Bucket: bucketName,
      Key: s3Key,
      Body: file.buffer,
      ContentType: mimeType,
    }));

    // 3. Mark as UPLOADED
    await pool.query(`UPDATE Document SET status = 'UPLOADED' WHERE document_id = ?`, [documentId]);

    res.json({
      success: true,
      documentId,
      status: 'UPLOADED',
      originalFilename // Include this in response so frontend gets the actual filename
    });
  } catch (error: any) {
    try { fs.appendFileSync('error_log.txt', `\n[UPLOAD S3/UPDATE ERROR] ${error.stack || error}\n`); } catch(e){}
    // 4. Mark as FAILED if crash
    await pool.query(`UPDATE Document SET status = 'FAILED' WHERE document_id = ?`, [documentId]);
    
    console.error('[Upload] Stack Trace:', error.stack || error);
    res.status(400).json({ success: false, error: 'Document upload failed. Storage error.', details: error.message });
  }
});
