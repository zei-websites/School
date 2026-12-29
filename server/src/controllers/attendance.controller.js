import Attendance from '../models/Attendance.js';
import Enrollment from '../models/Enrollment.js';
import AcademicYear from '../models/AcademicYear.js';
import SchoolClass from '../models/SchoolClass.js';
import { ApiError, asyncHandler, round2 } from '../utils/http.js';
import { resolveYear, assertUnlocked } from '../services/context.js';
import { teacherScopes, inScopes } from '../utils/access.js';
import { logAudit } from '../utils/audit.js';

const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// Academic year runs 1 April -> 31 March, and future dates are not allowed
function assertValidDate(date, year) {
  if (date > todayIST()) throw new ApiError(400, 'Attendance cannot be marked for a future date');
  if (date < `${year.startYear}-04-01` || date > `${year.startYear + 1}-03-31`) {
    throw new ApiError(400, `This date is outside the academic year ${year.name}`);
  }
}

// Class teachers may only use their own class + section
async function guardSection(req, yearId, classId, section) {
  const cls = await SchoolClass.findById(classId);
  if (!cls || !cls.sections.includes(section)) throw new ApiError(400, 'Invalid class or section');
  const scopes = await teacherScopes(req.user, yearId);
  if (!inScopes({ schoolClass: classId, section }, scopes)) throw new ApiError(403, 'This class/section is not assigned to you');
}

const studentsOf = (yearId, classId, section) =>
  Enrollment.find({ academicYear: yearId, schoolClass: classId, section, resultStatus: { $ne: 'LEFT' } })
    .populate('student', 'fullName admissionNo')
    .sort({ rollNo: 1 })
    .lean();

// All students of one class + section for one date
export const getSheet = asyncHandler(async (req, res) => {
  const { class: classId, section, date } = req.query;
  if (!classId || !section || !date) throw new ApiError(400, 'class, section and date are required');
  const year = await resolveYear(req);
  assertValidDate(date, year);
  await guardSection(req, year._id, classId, section);

  const enrollments = await studentsOf(year._id, classId, section);
  const records = await Attendance.find({ date, enrollment: { $in: enrollments.map((e) => e._id) } }).lean();
  const byEnr = new Map(records.map((r) => [String(r.enrollment), r.status]));

  res.json({
    date,
    isLocked: year.isLocked,
    rows: enrollments.map((e) => ({
      enrollmentId: e._id,
      rollNo: e.rollNo,
      name: e.student.fullName,
      admissionNo: e.student.admissionNo,
      status: byEnr.get(String(e._id)) || null,
    })),
  });
});

// Add or update attendance. Changes to an already saved status go to the audit log.
export const saveAttendance = asyncHandler(async (req, res) => {
  const { classId, section, date, entries } = req.body;
  const year = await resolveYear(req);
  assertUnlocked(year);
  assertValidDate(date, year);
  await guardSection(req, year._id, classId, section);

  const enrollments = await studentsOf(year._id, classId, section);
  const enrMap = new Map(enrollments.map((e) => [String(e._id), e]));
  if (entries.some((e) => !enrMap.has(e.enrollmentId))) {
    throw new ApiError(400, 'A student in the list does not belong to this class and section');
  }

  const existing = await Attendance.find({ date, enrollment: { $in: [...enrMap.keys()] } }).lean();
  const oldMap = new Map(existing.map((r) => [String(r.enrollment), r]));
  const changes = entries.filter((e) => oldMap.get(e.enrollmentId)?.status !== e.status);

  if (changes.length) {
    await Attendance.bulkWrite(
      changes.map((c) => ({
        updateOne: {
          filter: { enrollment: enrMap.get(c.enrollmentId)._id, date },
          update: {
            $set: {
              student: enrMap.get(c.enrollmentId).student._id,
              academicYear: year._id,
              schoolClass: classId,
              section,
              status: c.status,
              markedBy: req.user._id,
              markedByName: req.user.name,
            },
          },
          upsert: true,
        },
      }))
    );
  }

  for (const c of changes) {
    const old = oldMap.get(c.enrollmentId);
    if (!old) continue;
    const enr = enrMap.get(c.enrollmentId);
    await logAudit(req, {
      action: 'ATTENDANCE_UPDATED',
      entity: 'ATTENDANCE',
      entityId: old._id,
      before: { status: old.status },
      after: { status: c.status },
      meta: { student: enr.student.fullName, date, section },
    });
  }

  res.json({ message: `Attendance saved for ${changes.length} student(s)`, changed: changes.length });
});

// One student's attendance for one enrollment (academic year)
export const studentAttendance = asyncHandler(async (req, res) => {
  const enr = await Enrollment.findById(req.params.enrollmentId);
  if (!enr) throw new ApiError(404, 'Enrollment not found');
  const scopes = await teacherScopes(req.user, enr.academicYear);
  if (!inScopes(enr, scopes)) throw new ApiError(403, 'This student is not in your class');

  const year = await AcademicYear.findById(enr.academicYear);
  const records = await Attendance.find({ enrollment: enr._id }).sort({ date: -1 }).lean();

  const summary = { PRESENT: 0, ABSENT: 0, LATE: 0, LEAVE: 0 };
  records.forEach((r) => { summary[r.status] += 1; });
  // Late counts as present. Leave is not counted in the percentage.
  const counted = summary.PRESENT + summary.LATE + summary.ABSENT;
  const percentage = counted ? round2(((summary.PRESENT + summary.LATE) / counted) * 100) : null;

  res.json({
    year: year.name,
    summary,
    percentage,
    records: records.map((r) => ({ _id: r._id, date: r.date, status: r.status, markedByName: r.markedByName })),
  });
});
