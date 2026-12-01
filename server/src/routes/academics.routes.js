import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import * as c from '../controllers/academics.controller.js';
import * as v from '../validators/index.js';

const router = Router();
router.use(protect, authorize(ROLES.DEAN, ROLES.CLASS_TEACHER));

router.get('/marks', c.getMarkSheet);
router.post('/marks', validate(v.saveMarksSchema), c.saveMarks);
router.get('/results', c.results);
router.get('/top', c.topStudents);
router.get('/top/school', authorize(ROLES.DEAN), c.topSchool);
router.get('/report-card/:enrollmentId', c.reportCard);
router.patch('/enrollments/:enrollmentId/remark', validate(v.remarkSchema), c.setRemark);
export default router;
