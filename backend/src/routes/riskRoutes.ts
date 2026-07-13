import { Router } from 'express';
import { getRiskDashboardSummary, getProductComplianceTimeline } from '../controllers/riskDashboardController';

const router = Router();

router.get('/summary', getRiskDashboardSummary);
router.get('/timeline/:productId', getProductComplianceTimeline);

export default router;
