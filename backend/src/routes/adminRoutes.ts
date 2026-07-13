import { Router } from 'express';
import { 
  getAuthorities, 
  getRegulations, 
  getRegulationVersions, 
  getRegulationHierarchy,
  setRegulationVersionStatus
} from '../controllers/adminController';

const router = Router();

router.get('/authorities', getAuthorities);
router.get('/regulations', getRegulations);
router.get('/regulations/:regulationId/versions', getRegulationVersions);
router.get('/versions/:versionId/hierarchy', getRegulationHierarchy);
router.patch('/versions/:versionId/status', setRegulationVersionStatus);

export default router;
