import { Router } from 'express';
import { 
  getDomains, 
  getRegions, 
  getAuthorities, 
  getDocumentTypes, 
  getBootstrapData 
} from '../controllers/referenceDataController';

const router = Router();

router.get('/domains', getDomains);
router.get('/regions', getRegions);
router.get('/authorities', getAuthorities);
router.get('/document-types', getDocumentTypes);
router.get('/bootstrap', getBootstrapData);

export default router;
