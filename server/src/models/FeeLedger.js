import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    academicYear: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    schoolClass: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolClass', required: true },
    monthKey: { type: String, required: true }, // 2026-04
    monthLabel: { type: String, required: true }, // April 2026
    order: { type: Number, required: true }, // 0..11
    dueDate: { type: Date, required: true },
    heads: [{ name: String, amount: Number }], // snapshot of fee at creation time
    baseAmount: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    netAmount: { type: Number, required: true },
    principalPaid: { type: Number, default: 0 },
    finePaid: { type: Number, default: 0 },
    fineWaived: { type: Number, default: 0 },
    fineFrozen: { type: Number, default: 0 }, // fine stops growing once principal is cleared
    waiveLog: [{ by: String, amount: Number, reason: String, at: Date }],
    carriedForward: { type: Boolean, default: false },
    carriedAmount: { type: Number, default: 0 },
  },
  { timestamps: true }
);
schema.index({ enrollment: 1, monthKey: 1 }, { unique: true });
schema.index({ academicYear: 1, schoolClass: 1 });

export default mongoose.model('FeeLedger', schema);
