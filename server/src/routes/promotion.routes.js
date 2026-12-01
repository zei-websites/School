import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { preview, promote } from '../controllers/promotion.controller.js';
import { promotionSchema } from '../validators/index.js';

const router = Router();
router.use(protect, authorize(ROLES.DEAN));
router.get('/preview', preview);
router.post('/', validate(promotionSchema), promote);
export default router;
