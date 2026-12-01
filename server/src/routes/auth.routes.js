import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, me, changePassword } from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, changePasswordSchema } from '../validators/index.js';

const router = Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, message: { message: 'Too many login attempts. Please try again later.' } });

router.post('/login', loginLimiter, validate(loginSchema), login);
router.get('/me', protect, me);
router.post('/change-password', protect, validate(changePasswordSchema), changePassword);
export default router;
