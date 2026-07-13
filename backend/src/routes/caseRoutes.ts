import { Router } from 'express';
import { 
  getCases, 
  getCaseById, 
  updateCaseStatus, 
  assignCaseOwner, 
  addComment 
} from '../controllers/caseController';

const router = Router();

router.get('/', getCases);
router.get('/:id', getCaseById);
router.patch('/:id/status', updateCaseStatus);
router.patch('/:id/assign', assignCaseOwner);
router.post('/:id/comments', addComment);

export default router;
