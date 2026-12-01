import Student from '../models/Student.js';
import Enrollment from '../models/Enrollment.js';
import FeeLedger from '../models/FeeLedger.js';
import AcademicYear from '../models/AcademicYear.js';
import SchoolClass from '../models/SchoolClass.js';
import { ApiError, asyncHandler, escapeRegex, pageParams } from '../utils/http.js';
import { resolveYear, assertUnlocked, getSettings } from '../services/context.js';
import { generateLedgers, buildAccountsView, recalcUnpaidLedgers } from '../services/fees.js';
import { buildAcademicsView } from '../services/results.js';
import { buildExtraView } from '../services/extra.js';
import { teacherScopes, inScopes, scopeFilter } from '../utils/access.js';
import { nextAdmissionNo } from '../utils/numbers.js';
import { logAudit } from '../utils/audit.js';
import { ROLES } from '../utils/constants.js';

const basic = (s) => ({ _id: s._id, fullName: s.fullName, admissionNo: s.admissionNo, photoUrl: s.photoUrl, status: s.status });

async function nextRollNo(yearId, classId, section) {
  const last = await Enrollment.findOne({ academicYear: yearId, schoolClass: classId, section }).sort({ rollNo: -1 }).lean();
  return (last?.rollNo || 0) + 1;
}

// Students list: every role sees BASIC data only. Class teachers only see their own sections.
export const listStudents = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  const { q, classId, section } = req.query;
  const { page, limit, skip } = pageParams(req.query);
  const scopes = await teacherScopes(req.user, year._id);
  const filter = { academicYear: year._id, ...scopeFilter(scopes) };
  if (classId) filter.schoolClass = classId;
  if (section) filter.section = section;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.student = { $in: await Student.find({ $or: [{ fullName: rx }, { admissionNo: rx }] }).distinct('_id') };
  }
  const [rows, total] = await Promise.all([
    Enrollment.find(filter)
      .populate('student', 'fullName admissionNo photoUrl status')
      .populate('schoolClass', 'name order')
      .sort({ section: 1, rollNo: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Enrollment.countDocuments(filter),
  ]);
  res.json({
    items: rows.map((e) => ({
      enrollmentId: e._id,
      studentId: e.student._id,
      name: e.student.fullName,
      admissionNo: e.student.admissionNo,
      photoUrl: e.student.photoUrl,
      status: e.student.status,
      className: e.schoolClass.name,
      classId: e.schoolClass._id,
      classOrder: e.schoolClass.order,
      section: e.section,
      rollNo: e.rollNo,
      usesTransport: e.usesTransport,
    })),
    total,
    page,
    pages: Math.ceil(total / limit),
    year: { _id: year._id, name: year.name },
  });
});

// Dean only: admission = student + enrollment + automatic monthly fee ledger
export const createStudent = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  assertUnlocked(year);
  const { classId, section, usesTransport, discount, ...personal } = req.body;
  const cls = await SchoolClass.findById(classId);
  if (!cls || !cls.sections.includes(section)) throw new ApiError(400, 'Invalid class or section');

  const FeeStructure = (await import('../models/FeeStructure.js')).default;
  if (!(await FeeStructure.exists({ academicYear: year._id, schoolClass: classId }))) {
    throw new ApiError(400, `Fee structure for ${cls.name} (${year.name}) is not set. Add it in Settings first.`);
  }

  const student = await Student.create({ ...personal, admissionNo: await nextAdmissionNo() });
  try {
    const enrollment = await Enrollment.create({
      student: student._id,
      academicYear: year._id,
      schoolClass: classId,
      section,
      rollNo: await nextRollNo(year._id, classId, section),
      usesTransport,
      discount: discount || { type: 'NONE', value: 0 },
    });
    await generateLedgers({ enrollment, year });
    res.status(201).json({ studentId: student._id, enrollmentId: enrollment._id, admissionNo: student.admissionNo });
  } catch (err) {
    await Enrollment.deleteMany({ student: student._id });
    await FeeLedger.deleteMany({ student: student._id });
    await Student.findByIdAndDelete(student._id);
    throw err;
  }
});

export const updateStudent = asyncHandler(async (req, res) => {
  const s = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!s) throw new ApiError(404, 'Student not found');
  res.json(s);
});

// Dean only: change section or transport (transport change only affects months that are still unpaid)
export const updateEnrollment = asyncHandler(async (req, res) => {
  const enr = await Enrollment.findById(req.params.id);
  if (!enr) throw new ApiError(404, 'Enrollment not found');
  assertUnlocked(await AcademicYear.findById(enr.academicYear));
  const before = { section: enr.section, usesTransport: enr.usesTransport };

  if (req.body.section && req.body.section !== enr.section) {
    const cls = await SchoolClass.findById(enr.schoolClass);
    if (!cls.sections.includes(req.body.section)) throw new ApiError(400, 'Invalid section');
    enr.section = req.body.section;
    enr.rollNo = await nextRollNo(enr.academicYear, enr.schoolClass, enr.section);
  }
  let updatedMonths = 0;
  if (typeof req.body.usesTransport === 'boolean' && req.body.usesTransport !== enr.usesTransport) {
    enr.usesTransport = req.body.usesTransport;
    updatedMonths = await recalcUnpaidLedgers(enr, await getSettings());
    await logAudit(req, { action: 'TRANSPORT_CHANGED', entity: 'FEES', entityId: enr._id, before, after: { usesTransport: enr.usesTransport }, meta: { updatedMonths } });
  }
  await enr.save();
  res.json({ enrollment: enr, updatedMonths });
});

// One student, one page. Each role only receives the sections it is allowed to see.
export const getProfile = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id).lean();
  if (!student) throw new ApiError(404, 'Student not found');

  let enr;
  if (req.query.year) enr = await Enrollment.findOne({ student: student._id, academicYear: req.query.year });
  if (!enr) {
    const active = await AcademicYear.findOne({ isActive: true });
    enr = (active && (await Enrollment.findOne({ student: student._id, academicYear: active._id }))) ||
      (await Enrollment.findOne({ student: student._id }).sort({ createdAt: -1 }));
  }
  if (!enr) throw new ApiError(404, 'This student has no enrollment');

  const scopes = await teacherScopes(req.user, enr.academicYear);
  if (!inScopes(enr, scopes)) throw new ApiError(403, 'This student is not in your class');

  const [year, cls, allEnrollments] = await Promise.all([
    AcademicYear.findById(enr.academicYear).lean(),
    SchoolClass.findById(enr.schoolClass).lean(),
    Enrollment.find({ student: student._id }).populate('academicYear', 'name startYear').lean(),
  ]);

  const role = req.user.role;
  const out = {
    basic: {
      ...basic(student),
      className: cls.name,
      classSections: cls.sections.length,
      section: enr.section,
      rollNo: enr.rollNo,
      year: { _id: year._id, name: year.name, isLocked: year.isLocked },
      enrollmentId: enr._id,
      resultStatus: enr.resultStatus,
    },
    years: allEnrollments.map((e) => ({ yearId: e.academicYear._id, name: e.academicYear.name })),
  };
  if (role === ROLES.DEAN) {
    out.personal = student;
    out.enrollment = enr;
  }
  if (role === ROLES.ACCOUNTS || role === ROLES.DEAN) out.accounts = await buildAccountsView(enr._id);
  if (role === ROLES.CLASS_TEACHER || role === ROLES.DEAN) {
    out.academics = await buildAcademicsView({
      enrollmentId: enr._id,
      studentId: student._id,
      yearId: enr.academicYear,
      classId: enr.schoolClass,
      remark: enr.teacherRemark,
      resultStatus: enr.resultStatus,
    });
  }
  if (role === ROLES.PT_TEACHER || role === ROLES.DEAN) out.extra = await buildExtraView(student._id);
  res.json(out);
});
