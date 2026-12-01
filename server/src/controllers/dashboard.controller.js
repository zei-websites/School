import Enrollment from '../models/Enrollment.js';
import Activity from '../models/Activity.js';
import AuditLog from '../models/AuditLog.js';
import Payment from '../models/Payment.js';
import { asyncHandler } from '../utils/http.js';
import { resolveYear } from '../services/context.js';
import { feeStats, getDefaulters } from '../services/fees.js';
import { computeResults } from '../services/results.js';

async function classStrength(yearId) {
  const rows = await Enrollment.aggregate([
    { $match: { academicYear: yearId, resultStatus: { $ne: 'LEFT' } } },
    { $group: { _id: { c: '$schoolClass', s: '$section' }, count: { $sum: 1 } } },
    { $lookup: { from: 'schoolclasses', localField: '_id.c', foreignField: '_id', as: 'cls' } },
    { $unwind: '$cls' },
    { $project: { _id: 0, className: '$cls.name', order: '$cls.order', section: '$_id.s', count: 1 } },
    { $sort: { order: 1, section: 1 } },
  ]);
  const byClass = new Map();
  rows.forEach((r) => {
    const cur = byClass.get(r.className) || { className: r.className, order: r.order, total: 0, sections: [] };
    cur.total += r.count;
    cur.sections.push({ section: r.section, count: r.count });
    byClass.set(r.className, cur);
  });
  return [...byClass.values()];
}

export const deanDashboard = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  const [strength, fees, defaulters, top, audit, activities] = await Promise.all([
    classStrength(year._id),
    feeStats(year),
    getDefaulters(year._id, { limit: 8 }),
    computeResults({ yearId: year._id, examId: 'overall' }),
    AuditLog.find().sort({ createdAt: -1 }).limit(8).lean(),
    Activity.find({ academicYear: year._id }).populate('student', 'fullName').sort({ createdAt: -1 }).limit(6).lean(),
  ]);
  res.json({
    year: year.name,
    totalStudents: strength.reduce((s, c) => s + c.total, 0),
    classStrength: strength,
    fees,
    defaulters,
    topPerformers: top.slice(0, 5),
    recentAudit: audit,
    recentActivities: activities,
  });
});

export const accountsDashboard = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  const [fees, defaulters, recent] = await Promise.all([
    feeStats(year),
    getDefaulters(year._id, { limit: 10 }),
    Payment.find({ academicYear: year._id }).populate('student', 'fullName admissionNo').sort({ paymentDate: -1 }).limit(8).lean(),
  ]);
  res.json({ year: year.name, fees, defaulters, recentPayments: recent });
});
