import mongoose from 'mongoose';
import FeeLedger from '../models/FeeLedger.js';
import Payment from '../models/Payment.js';
import Enrollment from '../models/Enrollment.js';
import AcademicYear from '../models/AcademicYear.js';
import { ApiError, asyncHandler, round2, pageParams, escapeRegex } from '../utils/http.js';
import { resolveYear, assertUnlocked, getSettings } from '../services/context.js';
import { viewLedger, buildAccountsView, recalcUnpaidLedgers, getDefaulters, feeStats } from '../services/fees.js';
import { nextReceiptNo } from '../utils/numbers.js';
import { logAudit } from '../utils/audit.js';
import Student from '../models/Student.js';

export const studentAccounts = asyncHandler(async (req, res) => {
  const enr = await Enrollment.findById(req.params.enrollmentId).populate('student', 'fullName admissionNo').populate('schoolClass', 'name');
  if (!enr) throw new ApiError(404, 'Enrollment not found');
  res.json({
    student: { name: enr.student.fullName, admissionNo: enr.student.admissionNo, className: enr.schoolClass.name, section: enr.section },
    ...(await buildAccountsView(enr._id)),
  });
});

// Take a payment for one or more months. Fine is paid first, then the fee.
export const createPayment = asyncHandler(async (req, res) => {
  const { enrollmentId, items, mode, reference, remarks } = req.body;
  const enr = await Enrollment.findById(enrollmentId);
  if (!enr) throw new ApiError(404, 'Enrollment not found');
  const year = await AcademicYear.findById(enr.academicYear);
  assertUnlocked(year);
  const ids = items.map((i) => i.ledgerId);
  if (new Set(ids).size !== ids.length) throw new ApiError(400, 'Same month added twice');

  const settings = await getSettings();
  const now = new Date();
  let payment;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const ledgers = await FeeLedger.find({ _id: { $in: ids }, enrollment: enr._id }).session(session);
      if (ledgers.length !== ids.length) throw new ApiError(400, 'One or more months do not belong to this student');
      const pItems = [];
      let total = 0;
      for (const it of items) {
        const l = ledgers.find((x) => String(x._id) === it.ledgerId);
        const v = viewLedger(l, settings, now);
        const amount = round2(it.amount);
        if (v.totalDue <= 0) throw new ApiError(400, `${l.monthLabel} has nothing due`);
        if (amount > v.totalDue + 0.001) throw new ApiError(400, `Amount for ${l.monthLabel} is more than the due (₹${v.totalDue})`);
        const fine = round2(Math.min(amount, v.fineDue));
        const principal = round2(amount - fine);
        l.finePaid = round2(l.finePaid + fine);
        l.principalPaid = round2(l.principalPaid + principal);
        if (l.netAmount - l.principalPaid <= 0.001) l.fineFrozen = round2(l.finePaid + l.fineWaived);
        await l.save({ session });
        pItems.push({ ledger: l._id, monthLabel: l.monthLabel, principal, fine });
        total = round2(total + amount);
      }
      const receiptNo = await nextReceiptNo(year.startYear, session);
      [payment] = await Payment.create(
        [{ receiptNo, enrollment: enr._id, student: enr.student, academicYear: year._id, items: pItems, totalAmount: total, mode, reference, remarks, paymentDate: now, receivedBy: req.user._id, receivedByName: req.user.name }],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }
  await logAudit(req, { action: 'PAYMENT_CREATED', entity: 'FEES', entityId: payment._id, after: { receiptNo: payment.receiptNo, total: payment.totalAmount, mode, items: payment.items } });
  res.status(201).json(payment);
});

// Receipts are never deleted. A wrong receipt is cancelled with a reason and the dues come back.
export const cancelPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new ApiError(404, 'Receipt not found');
  if (payment.status === 'CANCELLED') throw new ApiError(400, 'Receipt is already cancelled');
  assertUnlocked(await AcademicYear.findById(payment.academicYear));
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      for (const it of payment.items) {
        const l = await FeeLedger.findById(it.ledger).session(session);
        if (!l) continue;
        l.principalPaid = round2(Math.max(0, l.principalPaid - it.principal));
        l.finePaid = round2(Math.max(0, l.finePaid - it.fine));
        l.fineFrozen = 0;
        await l.save({ session });
      }
      payment.status = 'CANCELLED';
      payment.cancelReason = req.body.reason;
      payment.cancelledBy = req.user.name;
      payment.cancelledAt = new Date();
      await payment.save({ session });
    });
  } finally {
    await session.endSession();
  }
  await logAudit(req, { action: 'PAYMENT_CANCELLED', entity: 'FEES', entityId: payment._id, before: { status: 'ACTIVE', receiptNo: payment.receiptNo, total: payment.totalAmount }, after: { status: 'CANCELLED' }, reason: req.body.reason });
  res.json(payment);
});

// Day book / receipts list
export const listPayments = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  const { from, to, mode, status, q } = req.query;
  const { page, limit, skip } = pageParams(req.query);
  const filter = { academicYear: year._id };
  if (mode) filter.mode = mode;
  if (status) filter.status = status;
  if (from || to) {
    filter.paymentDate = {};
    if (from) filter.paymentDate.$gte = new Date(`${from}T00:00:00+05:30`);
    if (to) filter.paymentDate.$lte = new Date(`${to}T23:59:59.999+05:30`);
  }
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const sIds = await Student.find({ $or: [{ fullName: rx }, { admissionNo: rx }] }).distinct('_id');
    filter.$or = [{ receiptNo: rx }, { student: { $in: sIds } }];
  }
  const [items, total, sum] = await Promise.all([
    Payment.find(filter).populate('student', 'fullName admissionNo').sort({ paymentDate: -1 }).skip(skip).limit(limit).lean(),
    Payment.countDocuments(filter),
    Payment.aggregate([{ $match: { ...filter, status: 'ACTIVE' } }, { $group: { _id: '$mode', total: { $sum: '$totalAmount' } } }]),
  ]);
  res.json({ items, total, pages: Math.ceil(total / limit), page, totalsByMode: sum.map((s) => ({ mode: s._id, total: round2(s.total) })) });
});

export const getPayment = asyncHandler(async (req, res) => {
  const p = await Payment.findById(req.params.id)
    .populate('student', 'fullName admissionNo phone')
    .populate({ path: 'enrollment', select: 'section rollNo schoolClass', populate: { path: 'schoolClass', select: 'name' } })
    .populate('academicYear', 'name')
    .lean();
  if (!p) throw new ApiError(404, 'Receipt not found');
  res.json({ ...p, schoolName: (await getSettings()).schoolName });
});

// Dean only
export const waiveFine = asyncHandler(async (req, res) => {
  const l = await FeeLedger.findById(req.params.id);
  if (!l) throw new ApiError(404, 'Fee month not found');
  assertUnlocked(await AcademicYear.findById(l.academicYear));
  const settings = await getSettings();
  const v = viewLedger(l, settings);
  if (v.fineDue <= 0) throw new ApiError(400, 'There is no fine to waive for this month');
  const amount = round2(req.body.amount ?? v.fineDue);
  if (amount > v.fineDue + 0.001) throw new ApiError(400, `Waiver cannot be more than the fine due (₹${v.fineDue})`);
  const before = { fineWaived: l.fineWaived, fineDue: v.fineDue };
  l.fineWaived = round2(l.fineWaived + amount);
  l.waiveLog.push({ by: req.user.name, amount, reason: req.body.reason, at: new Date() });
  if (l.netAmount - l.principalPaid <= 0.001) l.fineFrozen = round2(l.finePaid + l.fineWaived);
  await l.save();
  await logAudit(req, { action: 'FINE_WAIVED', entity: 'FEES', entityId: l._id, before, after: { fineWaived: l.fineWaived, month: l.monthLabel }, reason: req.body.reason });
  res.json(viewLedger(l, settings));
});

// Accounts or Dean: sibling / staff-child / scholarship discount (applies to months not yet paid)
export const updateDiscount = asyncHandler(async (req, res) => {
  const enr = await Enrollment.findById(req.params.enrollmentId);
  if (!enr) throw new ApiError(404, 'Enrollment not found');
  assertUnlocked(await AcademicYear.findById(enr.academicYear));
  const before = enr.discount?.toObject?.() ?? enr.discount;
  enr.discount = { type: req.body.type, value: req.body.value, reason: req.body.reason };
  await enr.save();
  const updatedMonths = await recalcUnpaidLedgers(enr, await getSettings());
  await logAudit(req, { action: 'DISCOUNT_CHANGED', entity: 'FEES', entityId: enr._id, before, after: enr.discount, reason: req.body.reason, meta: { updatedMonths } });
  res.json({ discount: enr.discount, updatedMonths });
});

export const defaulters = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  res.json(await getDefaulters(year._id, { classId: req.query.class, section: req.query.section, limit: Math.min(500, parseInt(req.query.limit) || 100) }));
});

export const summary = asyncHandler(async (req, res) => {
  const year = await resolveYear(req);
  res.json({ year: year.name, ...(await feeStats(year)) });
});
