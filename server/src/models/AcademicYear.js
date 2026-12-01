import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true }, // e.g. 2026-27
    startYear: { type: Number, required: true }, // April of this year
    isActive: { type: Boolean, default: false },
    isLocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('AcademicYear', schema);
