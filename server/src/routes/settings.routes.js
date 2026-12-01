import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';
import * as c from '../controllers/settings.controller.js';
import * as v from '../validators/index.js';

const router = Router();
const dean = authorize(ROLES.DEAN);
router.use(protect); // everybody logged in can READ settings (dropdowns); only the Dean can change them

router.get('/general', c.getGeneral);
router.put('/general', dean, validate(v.generalSettingsSchema), c.updateGeneral);

router.get('/years', c.listYears);
router.post('/years', dean, validate(v.yearSchema), c.createYear);
router.patch('/years/:id/activate', dean, c.activateYear);
router.patch('/years/:id/toggle-lock', dean, c.toggleLockYear);

router.get('/classes', c.listClasses);
router.post('/classes', dean, validate(v.classSchema), c.createClass);
router.put('/classes/:id', dean, validate(v.classSchema), c.updateClass);
router.delete('/classes/:id', dean, c.deleteClass);

router.get('/assignments', c.listAssignments);
router.put('/assignments', dean, validate(v.assignmentSchema), c.saveAssignment);
router.delete('/assignments/:id', dean, c.deleteAssignment);

router.get('/fee-structures', authorize(ROLES.DEAN, ROLES.ACCOUNTS), c.listFeeStructures);
router.put('/fee-structures', dean, validate(v.feeStructureSchema), c.saveFeeStructure);

router.get('/subjects', c.listSubjects);
router.post('/subjects', dean, validate(v.subjectSchema), c.createSubject);
router.put('/subjects/:id', dean, validate(v.subjectSchema.pick({ name: true })), c.updateSubject);
router.delete('/subjects/:id', dean, c.deleteSubject);

router.get('/exams', c.listExams);
router.post('/exams', dean, validate(v.examSchema), c.createExam);
router.put('/exams/:id', dean, validate(v.examSchema), c.updateExam);
router.delete('/exams/:id', dean, c.deleteExam);
export default router;
