import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import * as c from '../controllers/activity.controller.js';
import { activitySchema } from '../validators/index.js';

const router = Router();
router.use(protect, authorize(ROLES.PT_TEACHER, ROLES.DEAN));
router.get('/', c.listActivities);
router.get('/student-search', c.searchStudents);
router.post('/', validate(activitySchema), c.createActivity);
router.put('/:id', validate(activitySchema), c.updateActivity);
router.delete('/:id', c.deleteActivity);
export default router;
