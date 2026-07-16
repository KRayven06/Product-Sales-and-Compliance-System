import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';
import { ValidationRunner } from '../services/validationRunner';
import { ExplainabilityService } from '../services/explainabilityService';

export const getEvaluationTrace = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const pool = getDb();
  const [rows] = await pool.query<mysql.RowDataPacket[]>('SELECT * FROM COMPLIANCE_EVALUATION_TRACE WHERE evaluation_id = ?', [id]);
  res.json({ success: true, data: rows[0] || null });
});

export const getRuleLogs = asyncHandler(async (req: Request, res: Response) => {
  const { evaluationId } = req.params;
  const pool = getDb();
  const [rows] = await pool.query('SELECT * FROM RULE_EXECUTION_LOG WHERE evaluation_id = ?', [evaluationId]);
  res.json({ success: true, data: rows });
});

export const getRuleExplanation = asyncHandler(async (req: Request, res: Response) => {
  const { evaluationId, ruleId } = req.params;
  try {
    const trace = await ExplainabilityService.generateDeterministicExplanation(Number(evaluationId), Number(ruleId));
    res.json({ success: true, explanation: trace });
  } catch (err: any) {
    res.status(404).json({ success: false, error: err.message });
  }
});

export const getOcrTrace = asyncHandler(async (req: Request, res: Response) => {
  const { documentId } = req.params;
  const pool = getDb();
  const [rows] = await pool.query('SELECT * FROM OCR_EVALUATION_TRACE WHERE document_id = ? ORDER BY created_at ASC', [documentId]);
  res.json({ success: true, data: rows });
});

export const getTestCases = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const [rows] = await pool.query('SELECT * FROM RKMS_TEST_CASE');
  res.json({ success: true, data: rows });
});

export const runValidationTests = asyncHandler(async (req: Request, res: Response) => {
  const result = await ValidationRunner.runAllTestCases();
  res.json({ success: true, data: result });
});

export const runE2ETests = asyncHandler(async (req: Request, res: Response) => {
  const result = await ValidationRunner.runEndToEndIntegrationTests();
  res.json({ success: true, data: result });
});

export const getVerificationDashboard = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  
  // Run the actual test suite to get REAL accuracy
  const runnerResult = await ValidationRunner.runAllTestCases();
  
  // Compute real averages from RULE_EXECUTION_LOG if data exists
  const [evalTimeRows] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT AVG(TIMESTAMPDIFF(SECOND, start_time, end_time)) as avg_eval_sec
    FROM COMPLIANCE_EVALUATION_TRACE 
    WHERE end_time IS NOT NULL AND start_time IS NOT NULL
  `);
  
  const [ruleTimeRows] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT AVG(execution_time_ms) as avg_rule_ms
    FROM RULE_EXECUTION_LOG
  `);
  
  const [ocrTraceRows] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN status = 'ACCEPTED' THEN 1 ELSE 0 END) as accepted,
      SUM(CASE WHEN status = 'IGNORED' THEN 1 ELSE 0 END) as ignored
    FROM OCR_EVALUATION_TRACE
  `);
  
  const ocrTotal = ocrTraceRows[0].total || 0;
  const ocrAccepted = ocrTraceRows[0].accepted || 0;
  const canonicalMappingAccuracy = ocrTotal > 0 ? Math.round((ocrAccepted / ocrTotal) * 100) : 100;

  res.json({
    success: true,
    data: {
      // Test suite results (real accuracy)
      testCasesTotal: runnerResult.totalTests,
      testCasesPassed: runnerResult.passedCount,
      testCasesFailed: runnerResult.totalTests - runnerResult.passedCount,
      validationSuccessPercent: runnerResult.accuracy,
      
      // Production metrics from real data
      canonicalMappingAccuracy,
      ocrFieldsAccepted: ocrAccepted,
      ocrFieldsIgnored: ocrTraceRows[0].ignored || 0,
      
      // Performance metrics
      averageEvaluationTimeSec: evalTimeRows[0].avg_eval_sec ? Math.round(evalTimeRows[0].avg_eval_sec * 1000) / 1000 : 0,
      averageRuleTimeMs: ruleTimeRows[0].avg_rule_ms ? Math.round(ruleTimeRows[0].avg_rule_ms) : 0,
      
      // Detailed results
      details: runnerResult.details,
      _runnerRaw: runnerResult
    }
  });
});
