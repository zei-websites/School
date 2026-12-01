import Activity from '../models/Activity.js';
import Student from '../models/Student.js';
import { ApiError, asyncHandler, pageParams } from '../utils/http.js';
import { resolveYear, assertUnlocked } from '../services/context.js';
import AcademicYear from '../models/AcademicYear.js';
import Enrollment from '../models/Enrollment.js';

export const listActivities = asyncHandler(async (req, res) => {
  const { student, category, level, year } = req.query;
  const { page, limit, skip } = pageParams(req.query);
  const filter = {};
  if (student) filter.student = student;
  if (category) filter.category = category;
  if (level) filter.level = level;
  if (year) filter.academicYear = year;
  const [items, total] = await Promise.all([
    Activity.find(filter).populate('student', 'fullName admissionNo').populate('academicYear', 'name').sort({ activityDate: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Activity.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export const createActivity = asyncHandler(async (req, res) => {
  const { studentId, academicYear, ...rest } = req.body;
  if (!(await Student.exists({ _id: studentId }))) throw new ApiError(404, 'Student not found');
  const year = academicYear ? await AcademicYear.findById(academicYear) : await resolveYear(req);
  if (!year) throw new ApiError(404, 'Academic year not found');
  assertUnlocked(year);
  const item = await Activity.create({ ...rest, student: studentId, academicYear: year._id, createdBy: req.user._id });
  res.status(201).json(item);
});

export const updateActivity = asyncHandler(async (req, res) => {
  const { studentId, academicYear, ...rest } = req.body;
  const item = await Activity.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Activity not found');
  assertUnlocked(await AcademicYear.findById(item.academicYear));
  Object.assign(item, rest);
  await item.save();
  res.json(item);
});

export const deleteActivity = asyncHandler(async (req, res) => {
  const item = await Activity.findById(req.params.id);
  if (!item) throw new ApiError(404, 'Activity not found');
  assertUnlocked(await AcademicYear.findById(item.academicYear));
  await item.deleteOne();
  res.json({ message: 'Activity deleted' });
});

// Quick student lookup for the PT teacher's "add activity" form
export const searchStudents = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json([]);
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const ids = await Student.find({ $or: [{ fullName: rx }, { admissionNo: rx }], status: 'ACTIVE' }).limit(20).distinct('_id');
  const rows = await Enrollment.find({ academicYear: year._id, student: { $in: ids } }).populate('student', 'fullName admissionNo').populate('schoolClass', 'name').lean();
  res.json(rows.map((e) => ({ studentId: e.student._id, name: e.student.fullName, admissionNo: e.student.admissionNo, className: e.schoolClass.name, section: e.section })));
});
