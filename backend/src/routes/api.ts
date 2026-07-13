import { Router } from 'express';
import { login } from '../controllers/authController';
import { getProducts, getProductById, createProduct, updateProduct } from '../controllers/productController';
import { getSales, createSale } from '../controllers/saleController';
import { getComplianceRecords, getComplianceCoverage, getExplanation } from '../controllers/complianceController';
import { getDashboardSummary, getGraphData } from '../controllers/dashboardController';
import { getRegions } from '../controllers/regionController';
import { uploadDocument, upload } from '../controllers/uploadController';
import { protect, adminOnly } from '../middlewares/authMiddleware';
import { uploadRegulationPdf, getDrafts, approveDraft } from '../controllers/rkmsController';
import { getDocumentMetadata, getDocumentJson, extractDocumentManual } from '../controllers/documentController';
import adminRoutes from './adminRoutes';
import caseRoutes from './caseRoutes';
import riskRoutes from './riskRoutes';

const router = Router();

// Admin Routes
router.use('/admin', adminRoutes);

// Compliance Case Routes
router.use('/cases', caseRoutes);

// Risk Dashboard Routes
router.use('/risk', riskRoutes);

// Public Auth route
router.post('/login', login);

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
router.get('/dashboard-summary', getDashboardSummary);
router.get('/graph-data', getGraphData);

// Products
router.get('/products', getProducts);
router.get('/product/:id', getProductById);
// Protect mutations (ideally these would be protected, applying it now would break the frontend unless frontend sends the token)
// We will apply `protect` and `adminOnly` here when the frontend is ready to send the token.
// For now, we wire the controllers directly to not break the frontend immediately while we are just refactoring.
router.post('/product', createProduct);
router.put('/product/:id', updateProduct);

// Compliance
router.get('/compliance', getComplianceRecords);
router.get('/compliance/coverage', getComplianceCoverage);
router.get('/compliance/explanation/:violationId', getExplanation);

// Sales
router.get('/sales', getSales);
router.post('/sale', createSale);

// RKMS
router.post('/rkms/ingest', uploadRegulationPdf);
router.get('/rkms/drafts', getDrafts);
router.post('/rkms/approve/:draftId', approveDraft);

export default router;
