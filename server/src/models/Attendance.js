import mongoose from 'mongoose';
import { ATTENDANCE_STATUS } from '../utils/constants.js';

// One record per student per day
const schema = new mongoose.Schema(
  {
    enrollment: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    academicYear: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    schoolClass: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolClass', required: true },
    section: { type: String, required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    status: { type: String, enum: ATTENDANCE_STATUS, required: true },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    markedByName: String,
  },
  { timestamps: true }
);
schema.index({ enrollment: 1, date: 1 }, { unique: true });
schema.index({ academicYear: 1, schoolClass: 1, section: 1, date: 1 });

export default mongoose.model('Attendance', schema);
