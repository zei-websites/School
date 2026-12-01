import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';
import { listAudit } from '../controllers/audit.controller.js';

const router = Router();
router.get('/', protect, authorize(ROLES.DEAN), listAudit);
export default router;
