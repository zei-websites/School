import FeeLedger from '../models/FeeLedger.js';
import FeeStructure from '../models/FeeStructure.js';
import Payment from '../models/Payment.js';
import Enrollment from '../models/Enrollment.js';
import { getSettings } from './context.js';
import { ApiError, round2 } from '../utils/http.js';
import { MONTH_NAMES } from '../utils/constants.js';

const DAY = 86400000;
const startOfDay = (d) => new Date(new Date(d).getFullYear(), new Date(d).getMonth(), new Date(d).getDate());

// Academic year runs April -> March
export function monthsForYear(startYear, dueDay) {
  return Array.from({ length: 12 }, (_, i) => {
    const m = (3 + i) % 12;
    const y = startYear + (3 + i >= 12 ? 1 : 0);
    return {
      order: i,
      monthKey: `${y}-${String(m + 1).padStart(2, '0')}`,
      monthLabel: `${MONTH_NAMES[m]} ${y}`,
      dueDate: new Date(y, m, dueDay),
    };
  });
}

// Late fine = fixed amount (once) + per-day amount for every late day (after grace days), optional cap
export function computeFine(dueDate, rules, today = new Date()) {
  const daysLate = Math.floor((startOfDay(today) - startOfDay(dueDate)) / DAY) - (rules.graceDays || 0);
  if (daysLate <= 0) return { fine: 0, daysLate: 0 };
  let fine = rules.fixedAmount + rules.perDay * daysLate;
  if (rules.maxCap > 0) fine = Math.min(fine, rules.maxCap);
  return { fine: round2(fine), daysLate };
}

export function discountFor(rule, base) {
  if (!rule || rule.type === 'NONE' || !rule.value) return 0;
  const d = rule.type === 'PERCENT' ? (base * rule.value) / 100 : rule.value;
  return round2(Math.min(Math.max(d, 0), base));
}

// Totals for a ledger month. Previous dues are not discounted.
export function totalsForHeads(heads, discountRule) {
  const base = round2(heads.reduce((s, h) => s + h.amount, 0));
  const discountable = heads.filter((h) => h.name !== 'Previous Dues').reduce((s, h) => s + h.amount, 0);
  const discount = discountFor(discountRule, discountable);
  return { baseAmount: base, discount, netAmount: round2(base - discount) };
}

// Pure function (no DB) so the seed script can use it too
export function buildLedgerDocs({ enrollment, year, structure, settings, previousDues = 0 }) {
  const monthly = structure.heads.filter((h) => h.type === 'MONTHLY');
  const annual = structure.heads.filter((h) => h.type === 'ANNUAL');
  return monthsForYear(year.startYear, settings.dueDay).map((m, i) => {
    const heads = monthly.map((h) => ({ name: h.name, amount: h.amount }));
    if (enrollment.usesTransport) heads.push({ name: 'Transport', amount: settings.transportFee });
    if (i === 0) {
      annual.forEach((h) => heads.push({ name: h.name, amount: h.amount }));
      if (previousDues > 0) heads.push({ name: 'Previous Dues', amount: round2(previousDues) });
    }
    return {
      enrollment: enrollment._id,
      student: enrollment.student,
      academicYear: year._id,
      schoolClass: enrollment.schoolClass,
      ...m,
      heads,
      ...totalsForHeads(heads, enrollment.discount),
    };
  });
}

export async function generateLedgers({ enrollment, year, previousDues = 0, session }) {
  const [settings, structure] = await Promise.all([
    getSettings(),
    FeeStructure.findOne({ academicYear: year._id, schoolClass: enrollment.schoolClass }).lean(),
  ]);
  if (!structure) throw new ApiError(400, 'Fee structure is not set for this class and academic year. Add it in Settings first.');
  const docs = buildLedgerDocs({ enrollment, year, structure, settings, previousDues });
  return FeeLedger.insertMany(docs, { session });
}

// Re-applies heads + discount on ledger months that have no payment yet
export async function recalcUnpaidLedgers(enrollment, { transportFee }) {
  const ledgers = await FeeLedger.find({ enrollment: enrollment._id, principalPaid: 0, finePaid: 0, carriedForward: false });
  for (const l of ledgers) {
    let heads = l.heads.map((h) => ({ name: h.name, amount: h.amount }));
    const hasTransport = heads.some((h) => h.name === 'Transport');
    if (enrollment.usesTransport && !hasTransport) heads.push({ name: 'Transport', amount: transportFee });
    if (!enrollment.usesTransport && hasTransport) heads = heads.filter((h) => h.name !== 'Transport');
    l.heads = heads;
    Object.assign(l, totalsForHeads(heads, enrollment.discount));
    await l.save();
  }
  return ledgers.length;
}

// What the screen shows for one month
export function viewLedger(l, settings, today = new Date()) {
  const principalDue = round2(Math.max(0, l.netAmount - l.principalPaid));
  let fineTotal;
  let daysLate = 0;
  if (principalDue > 0 && !l.carriedForward) {
    const f = computeFine(l.dueDate, settings.lateFine, today);
    fineTotal = f.fine;
    daysLate = f.daysLate;
  } else {
    fineTotal = l.fineFrozen || 0;
  }
  const fineDue = l.carriedForward ? 0 : round2(Math.max(0, fineTotal - l.finePaid - l.fineWaived));
  const totalDue = l.carriedForward ? 0 : round2(principalDue + fineDue);
  const status = l.carriedForward ? 'CARRIED_FORWARD' : totalDue === 0 ? 'PAID' : l.principalPaid > 0 || l.finePaid > 0 ? 'PARTIAL' : 'UNPAID';
  return {
    _id: l._id,
    monthKey: l.monthKey,
    monthLabel: l.monthLabel,
    order: l.order,
    dueDate: l.dueDate,
    heads: l.heads,
    baseAmount: l.baseAmount,
    discount: l.discount,
    netAmount: l.netAmount,
    principalPaid: l.principalPaid,
    principalDue,
    fineTotal,
    finePaid: l.finePaid,
    fineWaived: l.fineWaived,
    fineDue,
    totalDue,
    carriedAmount: l.carriedAmount,
    daysLate,
    overdue: totalDue > 0 && daysLate > 0,
    status,
  };
}

export async function buildAccountsView(enrollmentId) {
  const settings = await getSettings();
  const [ledgers, payments, enrollment] = await Promise.all([
    FeeLedger.find({ enrollment: enrollmentId }).sort({ order: 1 }).lean(),
    Payment.find({ enrollment: enrollmentId }).sort({ paymentDate: -1 }).lean(),
    Enrollment.findById(enrollmentId).lean(),
  ]);
  const months = ledgers.map((l) => viewLedger(l, settings));
  const summary = months.reduce(
    (a, m) => ({
      totalFee: round2(a.totalFee + m.netAmount),
      totalFine: round2(a.totalFine + m.fineTotal - m.fineWaived),
      totalPaid: round2(a.totalPaid + m.principalPaid + m.finePaid),
      totalDue: round2(a.totalDue + m.totalDue),
    }),
    { totalFee: 0, totalFine: 0, totalPaid: 0, totalDue: 0 }
  );
  const previousDues = ledgers[0]?.heads?.find((h) => h.name === 'Previous Dues')?.amount || 0;
  return { discount: enrollment?.discount, usesTransport: enrollment?.usesTransport, previousDues, months, summary, payments };
}

// Unpaid + overdue totals grouped by student
export async function getDefaulters(yearId, { classId, section, limit = 10 } = {}) {
  const settings = await getSettings();
  const filter = { academicYear: yearId, carriedForward: false };
  if (classId) filter.schoolClass = classId;
  if (section) {
    const ids = await Enrollment.find({ academicYear: yearId, ...(classId && { schoolClass: classId }), section }).distinct('_id');
    filter.enrollment = { $in: ids };
  }
  const ledgers = await FeeLedger.find(filter).lean();
  const map = new Map();
  for (const l of ledgers) {
    const v = viewLedger(l, settings);
    if (!v.overdue) continue;
    const k = String(l.enrollment);
    const row = map.get(k) || { enrollmentId: l.enrollment, monthsOverdue: 0, totalDue: 0 };
    row.monthsOverdue += 1;
    row.totalDue = round2(row.totalDue + v.totalDue);
    map.set(k, row);
  }
  const rows = [...map.values()].sort((a, b) => b.totalDue - a.totalDue).slice(0, limit);
  const enrollments = await Enrollment.find({ _id: { $in: rows.map((r) => r.enrollmentId) } })
    .populate('student', 'fullName admissionNo phone')
    .populate('schoolClass', 'name')
    .lean();
  const byId = new Map(enrollments.map((e) => [String(e._id), e]));
  return {
    totalDefaulters: map.size,
    rows: rows.map((r) => {
      const e = byId.get(String(r.enrollmentId));
      return {
        ...r,
        studentId: e?.student?._id,
        name: e?.student?.fullName,
        admissionNo: e?.student?.admissionNo,
        phone: e?.student?.phone,
        className: e?.schoolClass?.name,
        section: e?.section,
      };
    }),
  };
}

// Dashboard numbers for fees
export async function feeStats(year) {
  const settings = await getSettings();
  const ledgers = await FeeLedger.find({ academicYear: year._id, carriedForward: false }).lean();
  const billed = {};
  let pending = 0;
  for (const l of ledgers) {
    billed[l.monthKey] = round2((billed[l.monthKey] || 0) + l.netAmount);
    pending += viewLedger(l, settings).totalDue;
  }
  const daily = await Payment.aggregate([
    { $match: { academicYear: year._id, status: 'ACTIVE' } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$paymentDate', timezone: 'Asia/Kolkata' } }, total: { $sum: '$totalAmount' } } },
  ]);
  const todayKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const monthKeyNow = todayKey.slice(0, 7);
  const collectedByMonth = {};
  let today = 0;
  for (const d of daily) {
    const mk = d._id.slice(0, 7);
    collectedByMonth[mk] = round2((collectedByMonth[mk] || 0) + d.total);
    if (d._id === todayKey) today = d.total;
  }
  const monthly = monthsForYear(year.startYear, settings.dueDay).map((m) => ({
    month: m.monthLabel.split(' ')[0].slice(0, 3),
    monthKey: m.monthKey,
    billed: billed[m.monthKey] || 0,
    collected: collectedByMonth[m.monthKey] || 0,
  }));
  return {
    todayCollection: round2(today),
    monthCollection: round2(collectedByMonth[monthKeyNow] || 0),
    totalPending: round2(pending),
    totalCollected: round2(Object.values(collectedByMonth).reduce((a, b) => a + b, 0)),
    monthly,
  };
}
