import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import { listUsers, createUser, updateUser, resetPassword } from '../controllers/user.controller.js';
import { createUserSchema, updateUserSchema, resetPasswordSchema } from '../validators/index.js';

const router = Router();
router.use(protect, authorize(ROLES.DEAN));
router.get('/', listUsers);
router.post('/', validate(createUserSchema), createUser);
router.patch('/:id', validate(updateUserSchema), updateUser);
router.post('/:id/reset-password', validate(resetPasswordSchema), resetPassword);
export default router;
