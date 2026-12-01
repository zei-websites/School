import mongoose from 'mongoose';
import { EXAM_TYPES } from '../utils/constants.js';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // Unit Test 1, Half Yearly, Annual
    type: { type: String, enum: EXAM_TYPES, required: true },
    academicYear: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    maxMarks: { type: Number, required: true, min: 1 }, // per subject
    order: { type: Number, default: 1 },
  },
  { timestamps: true }
);
schema.index({ name: 1, academicYear: 1 }, { unique: true });

export default mongoose.model('Exam', schema);
