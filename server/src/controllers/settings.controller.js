import AcademicYear from '../models/AcademicYear.js';
import SchoolClass from '../models/SchoolClass.js';
import Setting from '../models/Setting.js';
import FeeStructure from '../models/FeeStructure.js';
import Subject from '../models/Subject.js';
import Exam from '../models/Exam.js';
import ClassAssignment from '../models/ClassAssignment.js';
import User from '../models/User.js';
import Enrollment from '../models/Enrollment.js';
import { ApiError, asyncHandler } from '../utils/http.js';
import { getSettings } from '../services/context.js';
import { ROLES } from '../utils/constants.js';

// ----- general -----
export const getGeneral = asyncHandler(async (req, res) => res.json(await getSettings()));
export const updateGeneral = asyncHandler(async (req, res) => {
  await getSettings();
  res.json(await Setting.findOneAndUpdate({ key: 'general' }, { $set: req.body }, { new: true, runValidators: true }));
});

// ----- academic years -----
export const listYears = asyncHandler(async (req, res) => res.json(await AcademicYear.find().sort({ startYear: -1 })));
export const createYear = asyncHandler(async (req, res) => res.status(201).json(await AcademicYear.create(req.body)));
export const activateYear = asyncHandler(async (req, res) => {
  const year = await AcademicYear.findById(req.params.id);
  if (!year) throw new ApiError(404, 'Academic year not found');
  await AcademicYear.updateMany({}, { isActive: false });
  year.isActive = true;
  await year.save();
  res.json(year);
});
export const toggleLockYear = asyncHandler(async (req, res) => {
  const year = await AcademicYear.findById(req.params.id);
  if (!year) throw new ApiError(404, 'Academic year not found');
  year.isLocked = !year.isLocked;
  await year.save();
  res.json(year);
});

// ----- classes & sections -----
export const listClasses = asyncHandler(async (req, res) => res.json(await SchoolClass.find().sort({ order: 1 })));
export const createClass = asyncHandler(async (req, res) => res.status(201).json(await SchoolClass.create(req.body)));
export const updateClass = asyncHandler(async (req, res) => {
  const cls = await SchoolClass.findById(req.params.id);
  if (!cls) throw new ApiError(404, 'Class not found');
  // a section that already has students cannot be removed
  const removed = cls.sections.filter((s) => !req.body.sections.includes(s));
  for (const section of removed) {
    if (await Enrollment.exists({ schoolClass: cls._id, section })) {
      throw new ApiError(400, `Section ${section} has students and cannot be removed`);
    }
  }
  Object.assign(cls, req.body);
  await cls.save();
  res.json(cls);
});
export const deleteClass = asyncHandler(async (req, res) => {
  if (await Enrollment.exists({ schoolClass: req.params.id })) throw new ApiError(400, 'This class has students and cannot be deleted');
  await SchoolClass.findByIdAndDelete(req.params.id);
  res.json({ message: 'Class deleted' });
});

// ----- class teacher assignment -----
export const listAssignments = asyncHandler(async (req, res) => {
  const filter = req.query.year ? { academicYear: req.query.year } : {};
  res.json(await ClassAssignment.find(filter).populate('teacher', 'name email').populate('schoolClass', 'name order'));
});
export const saveAssignment = asyncHandler(async (req, res) => {
  const { academicYear, schoolClass, section, teacher } = req.body;
  const t = await User.findOne({ _id: teacher, role: ROLES.CLASS_TEACHER, isActive: true });
  if (!t) throw new ApiError(400, 'Selected user is not an active class teacher');
  const cls = await SchoolClass.findById(schoolClass);
  if (!cls || !cls.sections.includes(section)) throw new ApiError(400, 'Invalid class or section');
  const doc = await ClassAssignment.findOneAndUpdate(
    { academicYear, schoolClass, section },
    { teacher },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json(doc);
});
export const deleteAssignment = asyncHandler(async (req, res) => {
  await ClassAssignment.findByIdAndDelete(req.params.id);
  res.json({ message: 'Assignment removed' });
});

// ----- fee structure (class-wise, year-wise). Changes never touch already-created ledgers. -----
export const listFeeStructures = asyncHandler(async (req, res) => {
  const filter = req.query.year ? { academicYear: req.query.year } : {};
  res.json(await FeeStructure.find(filter).populate('schoolClass', 'name order'));
});
export const saveFeeStructure = asyncHandler(async (req, res) => {
  const { academicYear, schoolClass, heads } = req.body;
  res.json(await FeeStructure.findOneAndUpdate({ academicYear, schoolClass }, { heads }, { upsert: true, new: true, setDefaultsOnInsert: true }));
});

// ----- subjects -----
export const listSubjects = asyncHandler(async (req, res) => {
  const filter = req.query.class ? { schoolClass: req.query.class } : {};
  res.json(await Subject.find(filter).sort({ name: 1 }));
});
export const createSubject = asyncHandler(async (req, res) => res.status(201).json(await Subject.create(req.body)));
export const updateSubject = asyncHandler(async (req, res) => {
  const s = await Subject.findByIdAndUpdate(req.params.id, { name: req.body.name }, { new: true });
  if (!s) throw new ApiError(404, 'Subject not found');
  res.json(s);
});
export const deleteSubject = asyncHandler(async (req, res) => {
  await Subject.findByIdAndDelete(req.params.id);
  res.json({ message: 'Subject deleted' });
});

// ----- exams -----
export const listExams = asyncHandler(async (req, res) => {
  const filter = req.query.year ? { academicYear: req.query.year } : {};
  res.json(await Exam.find(filter).sort({ order: 1 }));
});
export const createExam = asyncHandler(async (req, res) => res.status(201).json(await Exam.create(req.body)));
export const updateExam = asyncHandler(async (req, res) => {
  const e = await Exam.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!e) throw new ApiError(404, 'Exam not found');
  res.json(e);
});
export const deleteExam = asyncHandler(async (req, res) => {
  const Mark = (await import('../models/Mark.js')).default;
  if (await Mark.exists({ exam: req.params.id })) throw new ApiError(400, 'Marks already exist for this exam, it cannot be deleted');
  await Exam.findByIdAndDelete(req.params.id);
  res.json({ message: 'Exam deleted' });
});
