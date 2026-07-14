import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDb } from '../database/connection';
import mysql from 'mysql2/promise';
import { generateExplanation } from '../services/ragService';
import { ComplianceReportService } from '../services/complianceReportService';

export const getComplianceReport = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const productId = parseInt(id, 10);
  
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
  const { status, severity, search } = req.query;
  const pool = getDb();
  
  // Fetch compliance reports with product info
  const [reportsRows] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT 
      cr.report_id, cr.status, cr.score, cr.timestamp,
      p.product_id, p.product_name, p.category, p.region_id
    FROM Compliance_Report cr
    JOIN Product p ON cr.product_id = p.product_id
    ORDER BY cr.timestamp DESC
  `);
  
  let records: any[] = [];

  for (const report of reportsRows) {
    if (report.status === 'NON_COMPLIANT' || report.status === 'PARTIALLY_COMPLIANT') {
      const [violations] = await pool.query<mysql.RowDataPacket[]>(`
        SELECT 
          v.reason, v.missing_evidence,
          r.rule_name, r.severity, c.clause_number as legal_reference, r.recommendation as recommended_fix,
          reg.name as regulation_name
        FROM Violation v
        JOIN RKMS_Rule r ON v.rule_id = r.rule_id
        JOIN RKMS_Requirement req ON r.req_id = req.req_id
        JOIN RKMS_Clause c ON req.clause_id = c.clause_id
        JOIN RKMS_Section s ON c.section_id = s.section_id
        JOIN RKMS_Regulation_Version rv ON s.version_id = rv.version_id
        JOIN RKMS_Regulation reg ON rv.regulation_id = reg.regulation_id
        WHERE v.report_id = ?
      `, [report.report_id]);

      violations.forEach((v: any, index: number) => {
        records.push({
          compliance_id: `comp-${report.product_id}-${index}`,
          product_id: report.product_id,
          product_name: report.product_name,
          regulation_name: v.regulation_name,
          rule_name: v.rule_name,
          status: report.status,
          check_date: report.timestamp,
          rule_violated: v.missing_evidence || v.reason,
          description: v.reason,
          severity: v.severity,
          engineering_fix: v.recommended_fix,
          citation: v.legal_reference,
          analyst_findings: v.missing_evidence || 'No specific evidence provided.',
          critic_validation: `Validated against ${v.regulation_name}. Product lacks necessary requirements.`,
          judge_verdict: `Violation confirmed: ${v.reason}`,
          confidence_score: report.score
        });
      });
    } else {
      records.push({
        compliance_id: `comp-${report.product_id}-ok`,
        product_id: report.product_id,
        product_name: report.product_name,
        regulation_name: 'All Applicable Regulations',
        rule_name: 'Clearance',
        status: report.status,
        check_date: report.timestamp,
        rule_violated: 'No violations detected.',
        description: 'System automatically verified all active compliance policies.',
        severity: 'NONE',
        engineering_fix: null,
        citation: null
      });
    }
  }

  // Include products that don't have a report yet as PENDING
  const [pendingProducts] = await pool.query<mysql.RowDataPacket[]>(`
    SELECT p.product_id, p.product_name, p.created_at
    FROM Product p
    LEFT JOIN Compliance_Report cr ON p.product_id = cr.product_id
    WHERE cr.report_id IS NULL
  `);

  pendingProducts.forEach((p: any) => {
    records.push({
      compliance_id: `comp-${p.product_id}-pending`,
      product_id: p.product_id,
      product_name: p.product_name,
      regulation_name: 'Pending Analysis',
      rule_name: 'Pending',
      status: 'PENDING',
      check_date: p.created_at,
      rule_violated: 'Pending',
      description: 'Pending',
      severity: 'NONE'
    });
  });
  
  if (status && status !== 'ALL') records = records.filter(r => r.status === status);
  if (severity && severity !== 'ALL') records = records.filter(r => r.severity === severity);
  if (search) {
    const s = (search as string).toLowerCase();
    records = records.filter(r => 
      r.product_name.toLowerCase().includes(s) || 
      (r.regulation_name && r.regulation_name.toLowerCase().includes(s)) ||
      (r.rule_name && r.rule_name.toLowerCase().includes(s))
    );
  }
  
  res.json({ success: true,    data: records
  });
});

export const getExplanation = asyncHandler(async (req: Request, res: Response) => {
  const { violationId } = req.params;
  const result = await generateExplanation(parseInt(violationId));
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
