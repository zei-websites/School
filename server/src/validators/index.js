import { z } from 'zod';
import { ROLE_LIST, EXAM_TYPES, PAYMENT_MODES, LEVELS, ACTIVITY_CATEGORIES, ATTENDANCE_STATUS } from '../utils/constants.js';

export const oid = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const optStr = z.string().trim().optional();
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

// ---------- auth & users ----------
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: password });
export const createUserSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().email(),
  password,
  role: z.enum(ROLE_LIST),
  phone: optStr,
});
export const updateUserSchema = z.object({
  name: z.string().trim().min(2).optional(),
  role: z.enum(ROLE_LIST).optional(),
  phone: optStr,
  isActive: z.boolean().optional(),
});
export const resetPasswordSchema = z.object({ newPassword: password });

// ---------- settings ----------
export const generalSettingsSchema = z.object({
  schoolName: z.string().trim().min(2).optional(),
  transportFee: z.number().min(0).optional(),
  dueDay: z.number().int().min(1).max(28).optional(),
  passPercent: z.number().min(0).max(100).optional(),
  lateFine: z
    .object({
      fixedAmount: z.number().min(0),
      perDay: z.number().min(0),
      graceDays: z.number().int().min(0),
      maxCap: z.number().min(0),
    })
    .optional(),
  houses: z.array(z.string().trim().min(1)).optional(),
});
export const yearSchema = z.object({ name: z.string().trim().min(4), startYear: z.number().int().min(2000).max(2100) });
export const classSchema = z.object({
  name: z.string().trim().min(1),
  order: z.number().int().min(0),
  sections: z.array(z.string().trim().min(1)).min(1),
});
export const assignmentSchema = z.object({
  academicYear: oid,
  schoolClass: oid,
  section: z.string().min(1),
  teacher: oid,
});
export const feeStructureSchema = z.object({
  academicYear: oid,
  schoolClass: oid,
  heads: z
    .array(z.object({ name: z.string().trim().min(1), amount: z.number().min(0), type: z.enum(['MONTHLY', 'ANNUAL']).default('MONTHLY') }))
    .min(1),
});
export const subjectSchema = z.object({ name: z.string().trim().min(1), schoolClass: oid });
export const examSchema = z.object({
  name: z.string().trim().min(1),
  type: z.enum(EXAM_TYPES),
  academicYear: oid,
  maxMarks: z.number().min(1),
  order: z.number().int().min(1).default(1),
});

// ---------- students ----------
const personalShape = {
  fullName: z.string().trim().min(2),
  dob: z.coerce.date(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  photoUrl: optStr,
  bloodGroup: optStr,
  religion: optStr,
  category: z.enum(['GENERAL', 'OBC', 'SC', 'ST', 'OTHER']).optional(),
  aadhaarNo: z.string().regex(/^\d{12}$/, 'Aadhaar must be 12 digits').optional().or(z.literal('')),
  father: z.object({ name: optStr, occupation: optStr }).optional(),
  mother: z.object({ name: optStr, occupation: optStr }).optional(),
  guardianName: optStr,
  phone: z.string().trim().min(7),
  whatsapp: optStr,
  email: z.string().email().optional().or(z.literal('')),
  currentAddress: optStr,
  permanentAddress: optStr,
  admissionDate: z.coerce.date().optional(),
  previousSchool: optStr,
  previousTcNo: optStr,
  emergencyContact: optStr,
  medicalNotes: optStr,
  status: z.enum(['ACTIVE', 'LEFT', 'TC_ISSUED', 'PASSED_OUT']).optional(),
};
const discountSchema = z.object({
  type: z.enum(['NONE', 'FLAT', 'PERCENT']),
  value: z.number().min(0).default(0),
  reason: optStr,
});
export const createStudentSchema = z.object({
  ...personalShape,
  classId: oid,
  section: z.string().min(1),
  usesTransport: z.boolean().default(false),
  discount: discountSchema.optional(),
});
export const updateStudentSchema = z.object(personalShape).partial();
export const updateEnrollmentSchema = z.object({ section: z.string().min(1).optional(), usesTransport: z.boolean().optional() });

// ---------- fees ----------
export const paymentSchema = z.object({
  enrollmentId: oid,
  items: z.array(z.object({ ledgerId: oid, amount: z.number().positive() })).min(1),
  mode: z.enum(PAYMENT_MODES),
  reference: optStr,
  remarks: optStr,
});
export const cancelPaymentSchema = z.object({ reason: z.string().trim().min(5, 'Please give a reason (min 5 characters)') });
export const waiveFineSchema = z.object({ amount: z.number().positive().optional(), reason: z.string().trim().min(5, 'Please give a reason') });
export const discountUpdateSchema = discountSchema.extend({ reason: z.string().trim().min(3, 'Reason is required') });

// ---------- academics ----------
export const saveMarksSchema = z.object({
  examId: oid,
  subjectId: oid,
  classId: oid,
  section: z.string().min(1),
  entries: z.array(z.object({ enrollmentId: oid, marks: z.number().min(0).nullable() })).min(1),
});
export const remarkSchema = z.object({ remark: z.string().trim().max(500) });

// ---------- attendance ----------
export const saveAttendanceSchema = z.object({
  classId: oid,
  section: z.string().min(1),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .refine((d) => !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d), 'Invalid date'),
  entries: z.array(z.object({ enrollmentId: oid, status: z.enum(ATTENDANCE_STATUS) })).min(1),
});

// ---------- activities ----------
export const activitySchema = z.object({
  studentId: oid,
  academicYear: oid.optional(),
  category: z.enum(ACTIVITY_CATEGORIES),
  title: z.string().trim().min(2),
  level: z.enum(LEVELS).default('SCHOOL'),
  result: optStr,
  activityDate: z.coerce.date().optional(),
  venue: optStr,
  inCharge: optStr,
  remarks: optStr,
});

// ---------- promotion ----------
export const promotionSchema = z.object({
  fromYear: oid,
  toYear: oid,
  lockFromYear: z.boolean().default(true),
  decisions: z
    .array(
      z.object({
        enrollmentId: oid,
        action: z.enum(['PROMOTE', 'DETAIN', 'LEFT']),
        section: z.string().optional(),
      })
    )
    .min(1),
});
