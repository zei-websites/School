import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { ROLES } from '../utils/constants.js';
import { deanDashboard, accountsDashboard } from '../controllers/dashboard.controller.js';

const router = Router();
router.use(protect);
router.get('/dean', authorize(ROLES.DEAN), deanDashboard);
router.get('/accounts', authorize(ROLES.ACCOUNTS, ROLES.DEAN), accountsDashboard);
export default router;
