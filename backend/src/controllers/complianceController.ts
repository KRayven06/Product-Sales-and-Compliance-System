import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';
import { generateExplanation } from '../services/ragService';
import { ComplianceReportService } from '../services/complianceReportService';

export const getComplianceReport = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const productId = parseInt(id as string, 10);
  
  if (isNaN(productId)) {
    return res.status(400).json({ success: false, message: 'Invalid product ID' });
  }

  const report = await ComplianceReportService.getComplianceReport(productId);
  
  if (!report) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  res.json({ success: true, report });
});

export const getComplianceRecords = asyncHandler(async (req: Request, res: Response) => {
  const pool = getDb();
  const { status, severity, search } = req.query;
  
  // 1. Fetch all product IDs
  const ownerCondition = (req as any).user ? `WHERE owner_id = ${mysql.escape((req as any).user.id)}` : `WHERE owner_id IS NULL`;
  const [products] = await pool.query<mysql.RowDataPacket[]>(`SELECT product_id FROM Product ${ownerCondition} ORDER BY created_at DESC`);
  
  // 2. Fetch full ComplianceReportDTO for each product
  const reports = await Promise.all(
    products.map((p: any) => ComplianceReportService.getComplianceReport(p.product_id))
  );

  // 3. Filter the reports based on query parameters
  let filteredReports = reports.filter((r): r is NonNullable<typeof r> => r !== null);

  if (status && status !== 'ALL') {
    filteredReports = filteredReports.filter(r => r.executiveSummary.status === status);
  }

  if (search) {
    const s = (search as string).toLowerCase();
    filteredReports = filteredReports.filter(r => 
      r.productName.toLowerCase().includes(s) || 
      r.evaluatedRules.some(rule => rule.ruleName.toLowerCase().includes(s) || rule.regulationName.toLowerCase().includes(s)) ||
      r.applicableRegulations.some(reg => reg.regulationName.toLowerCase().includes(s))
    );
  }

  // Note: the frontend previously relied on a flattened list of violations.
  // With SSOT, we return the unified DTO array. The frontend should be updated to consume this array.
  res.json({ success: true, data: filteredReports });
});

export const getExplanation = asyncHandler(async (req: Request, res: Response) => {
  const { violationId } = req.params;
  const result = await generateExplanation(parseInt(violationId as string, 10));
  res.json({ success: true, data: result });
});

export const getComplianceCoverage = asyncHandler(async (req: Request, res: Response) => {
  const { category } = req.query;
  if (!category) {
    res.status(400);
    throw new Error('Category is required');
  }

  const pool = getDb();
  
  const [regs] = await pool.query<mysql.RowDataPacket[]>('SELECT r.* FROM RKMS_Regulation r JOIN RKMS_Domain d ON r.domain_id = d.domain_id WHERE d.name = ?', [category]);
  const applicableRegs = regs as any[];
  
  if (applicableRegs.length === 0) {
    return res.json({ 
      success: true, coverage: 'NO_COVERAGE', details: { laws: 0, rules: 0 },
      message: 'Compliance cannot be evaluated due to insufficient regulatory data.'
    });
  }
  
  let rulesCount = 0;
  for (const reg of applicableRegs) {
    const [rules] = await pool.query<mysql.RowDataPacket[]>(`
      SELECT COUNT(*) as cnt FROM RKMS_Rule r
      JOIN RKMS_Requirement req ON r.req_id = req.req_id
      JOIN RKMS_Clause c ON req.clause_id = c.clause_id
      JOIN RKMS_Section s ON c.section_id = s.section_id
      JOIN RKMS_Regulation_Version rv ON s.version_id = rv.version_id
      WHERE rv.regulation_id = ?
    `, [reg.regulation_id]);
    rulesCount += rules[0].cnt;
  }
  
  res.json({
    success: true, coverage: 'FULL_COVERAGE', details: { laws: applicableRegs.length, rules: rulesCount },
    message: 'Sufficient regulatory data available.'
  });
});
