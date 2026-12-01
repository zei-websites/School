import mongoose from 'mongoose';
import { ACTIVITY_CATEGORIES, LEVELS } from '../utils/constants.js';

const schema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    academicYear: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    category: { type: String, enum: ACTIVITY_CATEGORIES, required: true },
    title: { type: String, required: true, trim: true }, // sport / event / award / club name
    level: { type: String, enum: LEVELS, default: 'SCHOOL' },
    result: String, // Winner, Runner-up, Participation, Captain...
    activityDate: Date,
    venue: String,
    inCharge: String,
    remarks: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);
schema.index({ student: 1, academicYear: 1 });

export default mongoose.model('Activity', schema);
