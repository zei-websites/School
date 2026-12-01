import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import * as c from '../controllers/student.controller.js';
import * as v from '../validators/index.js';

const router = Router();
router.use(protect);
router.get('/', c.listStudents); // basic data for all roles (class teacher: own sections only)
router.post('/', authorize(ROLES.DEAN), validate(v.createStudentSchema), c.createStudent);
router.get('/:id/profile', c.getProfile); // response is shaped by role
router.put('/:id', authorize(ROLES.DEAN), validate(v.updateStudentSchema), c.updateStudent);
router.patch('/enrollments/:id', authorize(ROLES.DEAN), validate(v.updateEnrollmentSchema), c.updateEnrollment);
export default router;
