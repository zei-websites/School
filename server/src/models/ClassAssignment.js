import mongoose from 'mongoose';

// Which class teacher is responsible for which class + section in a given year
const schema = new mongoose.Schema(
  {
    academicYear: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    schoolClass: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolClass', required: true },
    section: { type: String, required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);
schema.index({ academicYear: 1, schoolClass: 1, section: 1 }, { unique: true });

export default mongoose.model('ClassAssignment', schema);
