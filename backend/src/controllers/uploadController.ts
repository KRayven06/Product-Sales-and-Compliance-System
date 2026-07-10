import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';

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
  
  const originalFilename = file.originalname;
  const mimeType = file.mimetype;
  const fileSize = file.size;

  let s3Url = '';
  let s3Key = '';

  const fileExtension = originalFilename.split('.').pop();
  s3Key = bucketName ? `compliance-docs/${uuidv4()}.${fileExtension}` : `local-mock/${uuidv4()}-${originalFilename}`;
  s3Url = bucketName ? `https://${bucketName}.s3.amazonaws.com/${s3Key}` : `mock-s3://${s3Key}`;
  const usedBucket = bucketName || 'mock-bucket';

  const pool = getDb();
  
  // 1. Create DB row first with UPLOADING status
  const [result] = await pool.query<mysql.ResultSetHeader>(
    `INSERT INTO Document 
      (product_id, document_type, original_filename, mime_type, file_size, s3_bucket, s3_key, s3_url, status) 
     VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, 'UPLOADING')`,
    [docType, originalFilename, mimeType, fileSize, usedBucket, s3Key, s3Url]
  );
  
  const documentId = result.insertId;

  // 2. Upload to S3
  try {
    if (bucketName) {
      await s3Client.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: s3Key,
        Body: file.buffer,
        ContentType: mimeType,
      }));
    } else {
      console.warn('[AWS] AWS_S3_BUCKET_NAME is not set, simulating local upload state.');
    }

    // 3. Mark as UPLOADED
    await pool.query(`UPDATE Document SET status = 'UPLOADED' WHERE document_id = ?`, [documentId]);

    res.json({
      success: true,
      documentId,
      fileName: originalFilename,
      s3Url,
      uploadedAt: new Date().toISOString(),
      status: 'UPLOADED',
      message: 'Document uploaded successfully. Analysis has not started.'
    });
  } catch (error) {
    // 4. Mark as FAILED if crash
    await pool.query(`UPDATE Document SET status = 'FAILED' WHERE document_id = ?`, [documentId]);
    console.error('[Upload] S3 Upload Failed:', error);
    res.status(500).json({ success: false, error: 'Document upload failed. Storage error.' });
  }
});
