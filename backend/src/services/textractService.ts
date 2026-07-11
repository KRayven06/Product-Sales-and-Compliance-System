import { TextractClient, AnalyzeDocumentCommand } from "@aws-sdk/client-textract";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";

const textractClient = new TextractClient({ region: process.env.AWS_REGION || 'us-east-1' });
const s3Client = new S3Client({ region: process.env.AWS_REGION || 'us-east-1' });

export async function extractDocument(pool: any, documentId: number) {
  console.log(`[TEXTRACT] Service started for document ${documentId}`);
  // 1. Fetch Document from DB
  console.log(`[TEXTRACT] Reading document from DB`);
  const [docRows] = await pool.query('SELECT * FROM Document WHERE document_id = ?', [documentId]);
  if (docRows.length === 0) throw new Error(`Document ${documentId} not found`);
  const doc = docRows[0];

  if (!doc.s3_bucket || !doc.s3_key) {
    throw new Error(`Document ${documentId} is missing S3 bucket/key. Cannot perform OCR.`);
  }

  // 2. Create OCR_JOB
  const [jobResult] = await pool.query(
    `INSERT INTO OCR_JOB (document_id, status, started_at) VALUES (?, 'RUNNING', CURRENT_TIMESTAMP)`,
    [documentId]
  );
  const jobId = jobResult.insertId;
  const startTime = Date.now();

  try {
    // 3. Call AWS Textract
    console.log(`[TEXTRACT] Reading object from S3 and Sending AnalyzeDocumentCommand`);
    console.log(`[TEXTRACT_DEBUG] Bucket: ${doc.s3_bucket}`);
    console.log(`[TEXTRACT_DEBUG] Key: ${doc.s3_key}`);
    console.log(`[TEXTRACT_DEBUG] Region: ${process.env.AWS_REGION}`);

    const command = new AnalyzeDocumentCommand({
      Document: {
        S3Object: {
          Bucket: doc.s3_bucket,
          Name: doc.s3_key
        }
      },
      FeatureTypes: ["FORMS", "TABLES"]
    });

    const response = await textractClient.send(command);
    console.log(`[TEXTRACT] AWS response received. Blocks:`, response.Blocks?.length);

    // 4. Calculate Metadata
    const blocks = response.Blocks || [];
    const blocksCount = blocks.length;
    let pageCount = 0;
    let tablesCount = 0;
    let formsCount = 0;
    let wordsCount = 0;
    let confidenceSum = 0;
    let confidenceCount = 0;

    for (const block of blocks) {
      if (block.BlockType === 'PAGE') pageCount++;
      if (block.BlockType === 'TABLE') tablesCount++;
      if (block.BlockType === 'KEY_VALUE_SET') formsCount++;
      if (block.BlockType === 'WORD') wordsCount++;
      
      if (block.Confidence !== undefined) {
        confidenceSum += block.Confidence;
        confidenceCount++;
      }
    }

    const confidenceAverage = confidenceCount > 0 ? (confidenceSum / confidenceCount) : null;

    // 5. Save JSON to S3
    const resultS3Bucket = doc.s3_bucket; // Use the same bucket for results
    const resultS3Key = `textract-output/${documentId}-${uuidv4()}.json`;

    console.log(`[TEXTRACT] Uploading JSON to S3`);
    await s3Client.send(new PutObjectCommand({
      Bucket: resultS3Bucket,
      Key: resultS3Key,
      Body: JSON.stringify(response),
      ContentType: 'application/json'
    }));

    // 6. Update Document and OCR_JOB
    console.log(`[TEXTRACT] Updating OCR_JOB and Document tables`);
    const duration = Date.now() - startTime;
    const textractJobId = response.DocumentMetadata?.Pages ? 'SYNC_ANALYZE' : 'UNKNOWN';

    await pool.query(
      `UPDATE Document SET 
        ocr_status = 'COMPLETED',
        raw_ocr_s3_key = ?,
        page_count = ?,
        blocks_count = ?,
        tables_count = ?,
        forms_count = ?,
        words_count = ?,
        confidence_average = ?,
        textract_job_id = ?
       WHERE document_id = ?`,
      [resultS3Key, pageCount, blocksCount, tablesCount, formsCount, wordsCount, confidenceAverage, textractJobId, documentId]
    );

    await pool.query(
      `UPDATE OCR_JOB SET status = 'COMPLETED', finished_at = CURRENT_TIMESTAMP, duration = ?, pages_processed = ? WHERE job_id = ?`,
      [duration, pageCount, jobId]
    );
    console.log(`[TEXTRACT] Completed successfully for doc ${documentId}`);

    return { success: true, s3Key: resultS3Key, metadata: { pageCount, blocksCount, tablesCount, formsCount, wordsCount, confidenceAverage } };

  } catch (error: any) {
    const duration = Date.now() - startTime;
    const errorMessage = error.message || 'Unknown Textract Error';

    await pool.query(`UPDATE Document SET ocr_status = 'FAILED' WHERE document_id = ?`, [documentId]);
    await pool.query(
      `UPDATE OCR_JOB SET status = 'FAILED', finished_at = CURRENT_TIMESTAMP, duration = ?, error_message = ? WHERE job_id = ?`,
      [duration, errorMessage, jobId]
    );
    throw error;
  }
}

export async function getExtractedJson(s3Key: string) {
  const bucket = process.env.AWS_S3_BUCKET_NAME || 'mock-bucket'; // Textract output uses the same bucket
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: s3Key
  });
  const response = await s3Client.send(command);
  const str = await response.Body?.transformToString();
  return str ? JSON.parse(str) : {};
}
