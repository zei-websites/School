import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    academicYear: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    schoolClass: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolClass', required: true },
    heads: [
      {
        name: { type: String, required: true, trim: true },
        amount: { type: Number, required: true, min: 0 },
        type: { type: String, enum: ['MONTHLY', 'ANNUAL'], default: 'MONTHLY' }, // ANNUAL is added to the first month
      },
    ],
  },
  { timestamps: true }
);
schema.index({ academicYear: 1, schoolClass: 1 }, { unique: true });

export default mongoose.model('FeeStructure', schema);
