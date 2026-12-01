import Enrollment from '../models/Enrollment.js';
import Student from '../models/Student.js';
import FeeLedger from '../models/FeeLedger.js';
import FeeStructure from '../models/FeeStructure.js';
import AcademicYear from '../models/AcademicYear.js';
import SchoolClass from '../models/SchoolClass.js';
import { ApiError, asyncHandler, round2 } from '../utils/http.js';
import { assertUnlocked, getSettings } from '../services/context.js';
import { generateLedgers, viewLedger } from '../services/fees.js';
import { computeResults } from '../services/results.js';
import { logAudit } from '../utils/audit.js';

const dueOf = async (enrollmentId, settings) => {
  const ledgers = await FeeLedger.find({ enrollment: enrollmentId, carriedForward: false });
  return round2(ledgers.reduce((s, l) => s + viewLedger(l, settings).totalDue, 0));
};

// Shows who will be promoted, with result and pending dues, before the Dean confirms
export const preview = asyncHandler(async (req, res) => {
  const { fromYear, class: classId, section } = req.query;
  if (!fromYear || !classId) throw new ApiError(400, 'fromYear and class are required');
  const settings = await getSettings();
  const cls = await SchoolClass.findById(classId).lean();
  const next = await SchoolClass.findOne({ order: cls.order + 1 }).lean();
  const filter = { academicYear: fromYear, schoolClass: classId, resultStatus: 'PENDING' };
  if (section) filter.section = section;
  const enrollments = await Enrollment.find(filter).populate('student', 'fullName admissionNo').sort({ section: 1, rollNo: 1 }).lean();
  const results = await computeResults({ yearId: fromYear, classId, section, examId: 'overall' });
  const rMap = new Map(results.map((r) => [String(r.enrollmentId), r]));
  const rows = [];
  for (const e of enrollments) {
    const r = rMap.get(String(e._id));
    rows.push({
      enrollmentId: e._id,
      name: e.student.fullName,
      admissionNo: e.student.admissionNo,
      section: e.section,
      rollNo: e.rollNo,
      percentage: r?.percentage ?? null,
      passed: r?.passed ?? null,
      pendingDues: await dueOf(e._id, settings),
      suggested: r && r.passed === false ? 'DETAIN' : 'PROMOTE',
    });
  }
  res.json({ currentClass: cls.name, nextClass: next?.name || 'Passed out (last class)', nextClassSections: next?.sections || [], rows });
});

// Manual yearly promotion. Dean decides for every student: PROMOTE / DETAIN / LEFT.
export const promote = asyncHandler(async (req, res) => {
  const { fromYear, toYear, decisions, lockFromYear } = req.body;
  if (fromYear === toYear) throw new ApiError(400, 'From year and to year must be different');
  const [from, to] = await Promise.all([AcademicYear.findById(fromYear), AcademicYear.findById(toYear)]);
  if (!from || !to) throw new ApiError(404, 'Academic year not found');
  if (to.startYear <= from.startYear) throw new ApiError(400, 'The new year must come after the old year');
  assertUnlocked(to);
  assertUnlocked(from);
  const settings = await getSettings();
  const classes = await SchoolClass.find().lean();
  const byOrder = new Map(classes.map((c) => [c.order, c]));
  const byId = new Map(classes.map((c) => [String(c._id), c]));

  const summary = { promoted: 0, detained: 0, left: 0, passedOut: 0, errors: [] };
  for (const d of decisions) {
    const enr = await Enrollment.findOne({ _id: d.enrollmentId, academicYear: fromYear }).populate('student', 'fullName');
    if (!enr) { summary.errors.push({ enrollmentId: d.enrollmentId, error: 'Enrollment not found in the old year' }); continue; }
    if (enr.resultStatus !== 'PENDING') { summary.errors.push({ student: enr.student.fullName, error: 'Already processed' }); continue; }
    const name = enr.student.fullName;
    try {
      if (d.action === 'LEFT') {
        enr.resultStatus = 'LEFT';
        await enr.save();
        await Student.findByIdAndUpdate(enr.student._id, { status: 'LEFT' });
        summary.left++;
        continue;
      }
      const cur = byId.get(String(enr.schoolClass));
      let target = cur;
      if (d.action === 'PROMOTE') {
        target = byOrder.get(cur.order + 1);
        if (!target) {
          enr.resultStatus = 'PASSED_OUT';
          await enr.save();
          await Student.findByIdAndUpdate(enr.student._id, { status: 'PASSED_OUT' });
          summary.passedOut++;
          continue;
        }
      }
      if (!(await FeeStructure.exists({ academicYear: toYear, schoolClass: target._id }))) {
        throw new Error(`Fee structure for ${target.name} (${to.name}) is not set`);
      }
      const section = d.section && target.sections.includes(d.section) ? d.section : target.sections.includes(enr.section) ? enr.section : target.sections[0];
      const last = await Enrollment.findOne({ academicYear: toYear, schoolClass: target._id, section }).sort({ rollNo: -1 }).lean();
      const previousDues = await dueOf(enr._id, settings);
      const created = await Enrollment.create({
        student: enr.student._id, academicYear: toYear, schoolClass: target._id, section,
        rollNo: (last?.rollNo || 0) + 1, usesTransport: enr.usesTransport, discount: enr.discount,
      });
      await generateLedgers({ enrollment: created, year: to, previousDues });
      if (previousDues > 0) {
        const old = await FeeLedger.find({ enrollment: enr._id, carriedForward: false });
        for (const l of old) {
          const v = viewLedger(l, settings);
          if (v.totalDue > 0) { l.carriedForward = true; l.carriedAmount = v.totalDue; await l.save(); }
        }
      }
      enr.resultStatus = d.action === 'PROMOTE' ? 'PROMOTED' : 'DETAINED';
      await enr.save();
      d.action === 'PROMOTE' ? summary.promoted++ : summary.detained++;
    } catch (err) {
      summary.errors.push({ student: name, error: err.message });
    }
  }
  if (lockFromYear && !summary.errors.length) await AcademicYear.findByIdAndUpdate(fromYear, { isLocked: true });
  await logAudit(req, { action: 'YEAR_PROMOTION', entity: 'PROMOTION', entityId: toYear, after: summary, meta: { from: from.name, to: to.name } });
  res.json(summary);
});
