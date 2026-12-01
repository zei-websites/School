import Mark from '../models/Mark.js';
import Exam from '../models/Exam.js';
import Subject from '../models/Subject.js';
import Enrollment from '../models/Enrollment.js';
import AcademicYear from '../models/AcademicYear.js';
import Student from '../models/Student.js';
import { ApiError, asyncHandler } from '../utils/http.js';
import { resolveYear, assertUnlocked, getSettings } from '../services/context.js';
import { computeResults } from '../services/results.js';
import { teacherScopes, inScopes } from '../utils/access.js';
import { logAudit } from '../utils/audit.js';
import { ROLES } from '../utils/constants.js';
import { gradeFor } from '../utils/grading.js';
import { round2 } from '../utils/http.js';

// Class teachers may only touch their own class + section
async function guardSection(req, yearId, classId, section) {
  const scopes = await teacherScopes(req.user, yearId);
  if (!inScopes({ schoolClass: classId, section }, scopes)) throw new ApiError(403, 'This class/section is not assigned to you');
  return scopes;
}

// Grid for marks entry: one subject, one exam, one section
export const getMarkSheet = asyncHandler(async (req, res) => {
  const { exam: examId, subject: subjectId, class: classId, section } = req.query;
  if (!examId || !subjectId || !classId || !section) throw new ApiError(400, 'exam, subject, class and section are required');
  const exam = await Exam.findById(examId);
  if (!exam) throw new ApiError(404, 'Exam not found');
  await guardSection(req, exam.academicYear, classId, section);

  const enrollments = await Enrollment.find({ academicYear: exam.academicYear, schoolClass: classId, section, resultStatus: { $ne: 'LEFT' } })
    .populate('student', 'fullName admissionNo')
    .sort({ rollNo: 1 })
    .lean();
  const marks = await Mark.find({ exam: examId, subject: subjectId, enrollment: { $in: enrollments.map((e) => e._id) } }).lean();
  const byEnr = new Map(marks.map((m) => [String(m.enrollment), m.marksObtained]));
  res.json({
    exam: { _id: exam._id, name: exam.name, maxMarks: exam.maxMarks },
    rows: enrollments.map((e) => ({
      enrollmentId: e._id,
      rollNo: e.rollNo,
      name: e.student.fullName,
      admissionNo: e.student.admissionNo,
      marks: byEnr.has(String(e._id)) ? byEnr.get(String(e._id)) : null,
    })),
  });
});

// Save marks (every change is written to the audit log)
export const saveMarks = asyncHandler(async (req, res) => {
  const { examId, subjectId, classId, section, entries } = req.body;
  const exam = await Exam.findById(examId);
  if (!exam) throw new ApiError(404, 'Exam not found');
  assertUnlocked(await AcademicYear.findById(exam.academicYear));
  await guardSection(req, exam.academicYear, classId, section);
  const subject = await Subject.findOne({ _id: subjectId, schoolClass: classId });
  if (!subject) throw new ApiError(400, 'This subject does not belong to the selected class');

  const enrollments = await Enrollment.find({ _id: { $in: entries.map((e) => e.enrollmentId) }, academicYear: exam.academicYear, schoolClass: classId, section })
    .populate('student', 'fullName')
    .lean();
  const enrMap = new Map(enrollments.map((e) => [String(e._id), e]));
  const bad = entries.find((e) => !enrMap.has(e.enrollmentId));
  if (bad) throw new ApiError(400, 'A student in the list does not belong to this class and section');
  const over = entries.find((e) => e.marks !== null && e.marks > exam.maxMarks);
  if (over) throw new ApiError(400, `Marks cannot be more than ${exam.maxMarks} (${enrMap.get(over.enrollmentId).student.fullName})`);

  const existing = await Mark.find({ exam: examId, subject: subjectId, enrollment: { $in: [...enrMap.keys()] } });
  const exMap = new Map(existing.map((m) => [String(m.enrollment), m]));
  let changed = 0;
  for (const entry of entries) {
    const enr = enrMap.get(entry.enrollmentId);
    const cur = exMap.get(entry.enrollmentId);
    const meta = { student: enr.student.fullName, rollNo: enr.rollNo, subject: subject.name, exam: exam.name, section };
    if (entry.marks === null) {
      if (cur) {
        await cur.deleteOne();
        await logAudit(req, { action: 'MARKS_CLEARED', entity: 'MARKS', entityId: cur._id, before: { marks: cur.marksObtained }, after: { marks: null }, meta });
        changed++;
      }
    } else if (!cur) {
      const created = await Mark.create({ academicYear: exam.academicYear, exam: examId, enrollment: enr._id, student: enr.student._id, schoolClass: classId, section, subject: subjectId, marksObtained: entry.marks, maxMarks: exam.maxMarks, enteredBy: req.user._id });
      await logAudit(req, { action: 'MARKS_ADDED', entity: 'MARKS', entityId: created._id, before: null, after: { marks: entry.marks }, meta });
      changed++;
    } else if (cur.marksObtained !== entry.marks) {
      const before = cur.marksObtained;
      cur.marksObtained = entry.marks;
      cur.maxMarks = exam.maxMarks;
      cur.enteredBy = req.user._id;
      await cur.save();
      await logAudit(req, { action: 'MARKS_UPDATED', entity: 'MARKS', entityId: cur._id, before: { marks: before }, after: { marks: entry.marks }, meta });
      changed++;
    }
  }
  res.json({ message: `${changed} mark(s) saved`, changed });
});

export const results = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  const { class: classId, section, exam } = req.query;
  if (!classId) throw new ApiError(400, 'class is required');
  const scopes = await teacherScopes(req.user, year._id);
  const rows = await computeResults({ yearId: year._id, classId, section, examId: exam || 'overall', scopes });
  res.json({ year: year.name, count: rows.length, rows });
});

// Top 5 of a class (or one section). Class teachers only get their own sections.
export const topStudents = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  const { class: classId, section, exam } = req.query;
  if (!classId) throw new ApiError(400, 'class is required');
  const scopes = await teacherScopes(req.user, year._id);
  const rows = await computeResults({ yearId: year._id, classId, section, examId: exam || 'overall', scopes });
  res.json({ year: year.name, rows: rows.slice(0, 5) });
});

// School-wide top 5 (Dean)
export const topSchool = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  const rows = await computeResults({ yearId: year._id, examId: req.query.exam || 'overall' });
  res.json({ year: year.name, rows: rows.slice(0, 5) });
});

// Printable report card: subjects x exams
export const reportCard = asyncHandler(async (req, res) => {
  const enr = await Enrollment.findById(req.params.enrollmentId).populate('student', 'fullName admissionNo dob father mother photoUrl').populate('schoolClass', 'name').lean();
  if (!enr) throw new ApiError(404, 'Enrollment not found');
  const scopes = await teacherScopes(req.user, enr.academicYear);
  if (!inScopes(enr, scopes)) throw new ApiError(403, 'This student is not in your class');

  const [year, exams, subjects, marks, settings] = await Promise.all([
    AcademicYear.findById(enr.academicYear).lean(),
    Exam.find({ academicYear: enr.academicYear }).sort({ order: 1 }).lean(),
    Subject.find({ schoolClass: enr.schoolClass._id }).sort({ name: 1 }).lean(),
    Mark.find({ enrollment: enr._id }).lean(),
    getSettings(),
  ]);
  const key = (e, s) => `${e}:${s}`;
  const mm = new Map(marks.map((m) => [key(m.exam, m.subject), m]));
  const rows = subjects.map((s) => ({
    subject: s.name,
    marks: exams.map((e) => {
      const m = mm.get(key(e._id, s._id));
      return m ? { obtained: m.marksObtained, max: m.maxMarks } : null;
    }),
  }));
  const examTotals = exams.map((e) => {
    const ms = marks.filter((m) => String(m.exam) === String(e._id));
    const obtained = ms.reduce((a, m) => a + m.marksObtained, 0);
    const max = ms.reduce((a, m) => a + m.maxMarks, 0);
    const percentage = max ? round2((obtained / max) * 100) : null;
    return { exam: e.name, obtained, max, percentage, grade: percentage === null ? null : gradeFor(percentage) };
  });
  const ranks = {};
  for (const e of exams) {
    const r = await computeResults({ yearId: enr.academicYear, classId: enr.schoolClass._id, section: enr.section, examId: String(e._id) });
    ranks[e.name] = r.find((x) => String(x.enrollmentId) === String(enr._id))?.rank ?? null;
  }
  res.json({
    schoolName: settings.schoolName,
    year: year.name,
    student: { name: enr.student.fullName, admissionNo: enr.student.admissionNo, dob: enr.student.dob, father: enr.student.father?.name, mother: enr.student.mother?.name },
    className: enr.schoolClass.name,
    section: enr.section,
    rollNo: enr.rollNo,
    exams: exams.map((e) => ({ name: e.name, maxMarks: e.maxMarks })),
    rows,
    examTotals,
    ranks,
    remark: enr.teacherRemark,
    resultStatus: enr.resultStatus,
  });
});

export const setRemark = asyncHandler(async (req, res) => {
  const enr = await Enrollment.findById(req.params.enrollmentId);
  if (!enr) throw new ApiError(404, 'Enrollment not found');
  assertUnlocked(await AcademicYear.findById(enr.academicYear));
  const scopes = await teacherScopes(req.user, enr.academicYear);
  if (!inScopes(enr, scopes)) throw new ApiError(403, 'This student is not in your class');
  enr.teacherRemark = req.body.remark;
  await enr.save();
  res.json({ remark: enr.teacherRemark });
});
