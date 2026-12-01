import Enrollment from '../models/Enrollment.js';
import Mark from '../models/Mark.js';
import AcademicYear from '../models/AcademicYear.js';
import { getSettings } from './context.js';
import { scopeFilter } from '../utils/access.js';
import { gradeFor } from '../utils/grading.js';
import { round2 } from '../utils/http.js';

// Ranked result list. examId = a single exam id, or 'overall' (all exams of the year).
export async function computeResults({ yearId, classId, section, examId, scopes = null }) {
  const settings = await getSettings();
  const filter = { academicYear: yearId, resultStatus: { $ne: 'LEFT' }, ...scopeFilter(scopes) };
  if (classId) filter.schoolClass = classId;
  if (section) filter.section = section;

  const enrollments = await Enrollment.find(filter)
    .populate('student', 'fullName admissionNo photoUrl')
    .populate('schoolClass', 'name order')
    .lean();
  if (!enrollments.length) return [];

  const markFilter = { enrollment: { $in: enrollments.map((e) => e._id) } };
  const single = examId && examId !== 'overall';
  if (single) markFilter.exam = examId;
  const marks = await Mark.find(markFilter).populate('subject', 'name').lean();

  const byEnr = new Map();
  for (const m of marks) {
    const k = String(m.enrollment);
    if (!byEnr.has(k)) byEnr.set(k, []);
    byEnr.get(k).push(m);
  }

  const rows = [];
  for (const e of enrollments) {
    const ms = byEnr.get(String(e._id));
    if (!ms) continue;
    const total = ms.reduce((s, m) => s + m.marksObtained, 0);
    const max = ms.reduce((s, m) => s + m.maxMarks, 0);
    const percentage = round2((total / max) * 100);
    const subj = new Map();
    for (const m of ms) {
      const key = String(m.subject._id);
      const cur = subj.get(key) || { subject: m.subject.name, obtained: 0, max: 0 };
      cur.obtained += m.marksObtained;
      cur.max += m.maxMarks;
      subj.set(key, cur);
    }
    const subjects = [...subj.values()];
    const passed = single
      ? subjects.every((s) => (s.obtained / s.max) * 100 >= settings.passPercent)
      : percentage >= settings.passPercent;
    rows.push({
      enrollmentId: e._id,
      studentId: e.student._id,
      name: e.student.fullName,
      admissionNo: e.student.admissionNo,
      photoUrl: e.student.photoUrl,
      className: e.schoolClass.name,
      section: e.section,
      rollNo: e.rollNo,
      total,
      max,
      percentage,
      grade: gradeFor(percentage),
      passed,
      subjects,
    });
  }

  // Tie-break: percentage, then total marks, then name. Equal percentage shares a rank.
  rows.sort((a, b) => b.percentage - a.percentage || b.total - a.total || a.name.localeCompare(b.name));
  rows.forEach((r, i) => {
    r.rank = i > 0 && r.percentage === rows[i - 1].percentage ? rows[i - 1].rank : i + 1;
  });
  return rows;
}

// Everything the "Academic" tab and its graphs need
export async function buildAcademicsView({ enrollmentId, studentId, yearId, classId, remark, resultStatus }) {
  const marks = await Mark.find({ enrollment: enrollmentId })
    .populate('subject', 'name')
    .populate('exam', 'name order')
    .lean();

  const examMap = new Map();
  for (const m of marks) {
    const k = String(m.exam._id);
    const cur = examMap.get(k) || { examId: m.exam._id, exam: m.exam.name, order: m.exam.order, obtained: 0, max: 0, subjects: [] };
    cur.obtained += m.marksObtained;
    cur.max += m.maxMarks;
    cur.subjects.push({ subject: m.subject.name, obtained: m.marksObtained, max: m.maxMarks, percentage: round2((m.marksObtained / m.maxMarks) * 100) });
    examMap.set(k, cur);
  }

  const classAgg = await Mark.aggregate([
    { $match: { academicYear: yearId, schoolClass: classId } },
    { $group: { _id: '$exam', obtained: { $sum: '$marksObtained' }, max: { $sum: '$maxMarks' } } },
  ]);
  const classAvg = new Map(classAgg.map((c) => [String(c._id), round2((c.obtained / c.max) * 100)]));

  const exams = [...examMap.values()].sort((a, b) => a.order - b.order);
  const examWise = exams.map((e) => ({
    exam: e.exam,
    obtained: e.obtained,
    max: e.max,
    percentage: round2((e.obtained / e.max) * 100),
    classAverage: classAvg.get(String(e.examId)) ?? null,
  }));
  const latest = exams[exams.length - 1];
  const subjectWise = latest ? { exam: latest.exam, items: latest.subjects } : { exam: null, items: [] };

  // Year-by-year trend (overall % of every exam in each year)
  const [pastEnrollments, pastAgg] = await Promise.all([
    Enrollment.find({ student: studentId }).populate('academicYear', 'name startYear').populate('schoolClass', 'name').lean(),
    Mark.aggregate([
      { $match: { student: studentId } },
      { $group: { _id: '$enrollment', obtained: { $sum: '$marksObtained' }, max: { $sum: '$maxMarks' } } },
    ]),
  ]);
  const aggMap = new Map(pastAgg.map((a) => [String(a._id), a]));
  const yearWise = pastEnrollments
    .filter((e) => aggMap.has(String(e._id)))
    .sort((a, b) => a.academicYear.startYear - b.academicYear.startYear)
    .map((e) => {
      const a = aggMap.get(String(e._id));
      return { year: e.academicYear.name, className: e.schoolClass.name, percentage: round2((a.obtained / a.max) * 100), resultStatus: e.resultStatus };
    });

  return { examWise, subjectWise, yearWise, remark, resultStatus };
}
