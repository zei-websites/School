import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import * as c from '../controllers/fees.controller.js';
import * as v from '../validators/index.js';

const router = Router();
const money = authorize(ROLES.ACCOUNTS, ROLES.DEAN);
router.use(protect, money);

router.get('/summary', c.summary);
router.get('/defaulters', c.defaulters);
router.get('/student/:enrollmentId', c.studentAccounts);
router.get('/payments', c.listPayments);
router.get('/payments/:id', c.getPayment);
router.post('/payments', validate(v.paymentSchema), c.createPayment);
router.post('/payments/:id/cancel', validate(v.cancelPaymentSchema), c.cancelPayment);
router.post('/ledgers/:id/waive-fine', authorize(ROLES.DEAN), validate(v.waiveFineSchema), c.waiveFine);
router.patch('/enrollments/:enrollmentId/discount', validate(v.discountUpdateSchema), c.updateDiscount);
export default router;
