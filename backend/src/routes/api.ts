import { Router } from 'express';
import { login, register } from '../controllers/authController';
import { getProducts, getProductById, createProduct, updateProduct } from '../controllers/productController';
import { getSales, createSale } from '../controllers/saleController';
import { getComplianceRecords, getComplianceCoverage, getExplanation, getComplianceReport } from '../controllers/complianceController';
import { getDashboardSummary, getGraphData } from '../controllers/dashboardController';
import { getRegions } from '../controllers/regionController';
import { uploadDocument, upload } from '../controllers/uploadController';
import { protect, adminOnly, optionalAuth } from '../middlewares/authMiddleware';
import { uploadRegulationPdf, getDrafts, approveDraft, getRuleCoverage } from '../controllers/rkmsController';
import { getDocumentMetadata, getDocumentJson, extractDocumentManual } from '../controllers/documentController';
import { getEvaluationTrace, getRuleLogs, getOcrTrace, getTestCases, runValidationTests, runE2ETests, getVerificationDashboard, getRuleExplanation } from '../controllers/debugController';
import adminRoutes from './adminRoutes';
import caseRoutes from './caseRoutes';
import riskRoutes from './riskRoutes';
import referenceRoutes from './referenceRoutes';

const router = Router();

// Admin Routes
router.use('/admin', adminRoutes);

// Compliance Case Routes
router.use('/cases', caseRoutes);

// Risk Dashboard Routes
router.use('/risk', riskRoutes);

// Reference Data Routes
router.use('/reference', referenceRoutes);

// Public Auth routes
router.post('/login', login);
router.post('/register', register);

// Protected routes (require valid JWT token)
// For backward compatibility and easy testing without rewriting all frontend auth right away, 
// you can selectively apply the `protect` middleware. 
// Ideally: router.use(protect);

router.get('/regions', getRegions);
router.post('/upload', upload.single('file'), uploadDocument);

// Documents (OCR & Debug)
router.get('/documents/:id', getDocumentMetadata);
router.get('/documents/:id/json', getDocumentJson);
router.post('/documents/:id/extract', extractDocumentManual);

// Dashboard
router.get('/dashboard-summary', optionalAuth, getDashboardSummary);
router.get('/graph-data', optionalAuth, getGraphData);

// Products
router.get('/products', optionalAuth, getProducts);
router.get('/product/:id', optionalAuth, getProductById);
// Protect mutations (ideally these would be protected, applying it now would break the frontend unless frontend sends the token)
// We will apply `protect` and `adminOnly` here when the frontend is ready to send the token.
// For now, we wire the controllers directly to not break the frontend immediately while we are just refactoring.
router.post('/product', optionalAuth, createProduct);
router.put('/product/:id', optionalAuth, updateProduct);

// Compliance
router.get('/compliance', optionalAuth, getComplianceRecords);
router.get('/compliance/coverage', optionalAuth, getComplianceCoverage);
router.get('/compliance/explanation/:violationId', optionalAuth, getExplanation);
router.get('/products/:id/compliance-report', optionalAuth, getComplianceReport);

// Sales
router.get('/sales', optionalAuth, getSales);
router.post('/sale', optionalAuth, createSale);

// RKMS
router.post('/rkms/ingest', uploadRegulationPdf);
router.get('/rkms/drafts', getDrafts);
router.post('/rkms/approve/:draftId', approveDraft);
router.get('/rkms/coverage', getRuleCoverage);

// Debug & Validation
router.get('/debug/eval-state', async (req, res) => {
  const { getDb } = require('../database/connection');
  const pool = getDb();
  const [traces] = await pool.query('SELECT * FROM COMPLIANCE_EVALUATION_TRACE LIMIT 10');
  const [logs] = await pool.query('SELECT * FROM RULE_EXECUTION_LOG LIMIT 10');
  const [rulesCount] = await pool.query('SELECT COUNT(*) as count FROM RKMS_Rule');
  const [reqsCount] = await pool.query('SELECT COUNT(*) as count FROM RKMS_Requirement');
  const [versions] = await pool.query('SELECT * FROM RKMS_Regulation_Version');
  res.json({ traces, logs, rulesCount, reqsCount, versions });
});

router.get('/debug/evaluation-trace/:id', getEvaluationTrace);
router.get('/debug/rule-logs/:evaluationId', getRuleLogs);
router.get('/debug/rule-explanation/:evaluationId/:ruleId', getRuleExplanation);
router.get('/debug/ocr-trace/:documentId', getOcrTrace);
router.get('/debug/test-cases', getTestCases);
router.get('/debug/run-tests', runValidationTests);
router.post('/debug/run-e2e', runE2ETests);
router.get('/debug/verification-dashboard', getVerificationDashboard);

// Debug API aliases (short names)
router.get('/debug/evaluation/:id', getEvaluationTrace);
router.get('/debug/rules/:evaluationId', getRuleLogs);
router.get('/debug/ocr/:documentId', getOcrTrace);

export default router;
