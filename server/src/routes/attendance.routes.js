import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import * as c from '../controllers/attendance.controller.js';
import { saveAttendanceSchema } from '../validators/index.js';

const router = Router();
router.use(protect, authorize(ROLES.DEAN, ROLES.CLASS_TEACHER));
router.get('/', c.getSheet);
router.post('/', validate(saveAttendanceSchema), c.saveAttendance);
router.get('/student/:enrollmentId', c.studentAttendance);
export default router;
