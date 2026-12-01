import mongoose from 'mongoose';
import { PAYMENT_MODES } from '../utils/constants.js';

const schema = new mongoose.Schema(
  {
    receiptNo: { type: String, required: true, unique: true },
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    academicYear: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    items: [
      {
        ledger: { type: mongoose.Schema.Types.ObjectId, ref: 'FeeLedger' },
        monthLabel: String,
        principal: Number,
        fine: Number,
      },
    ],
    totalAmount: { type: Number, required: true },
    mode: { type: String, enum: PAYMENT_MODES, required: true },
    reference: String, // UPI txn id / cheque no.
    remarks: String,
    paymentDate: { type: Date, default: Date.now },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    receivedByName: String,
    status: { type: String, enum: ['ACTIVE', 'CANCELLED'], default: 'ACTIVE' }, // receipts are never deleted
    cancelReason: String,
    cancelledBy: String,
    cancelledAt: Date,
  },
  { timestamps: true }
);
schema.index({ paymentDate: -1 });
schema.index({ enrollment: 1 });

export default mongoose.model('Payment', schema);
