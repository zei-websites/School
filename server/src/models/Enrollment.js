import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    academicYear: { type: mongoose.Schema.Types.ObjectId, ref: 'AcademicYear', required: true },
    schoolClass: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolClass', required: true },
    section: { type: String, required: true },
    rollNo: { type: Number, required: true },
    usesTransport: { type: Boolean, default: false },
    discount: {
      type: { type: String, enum: ['NONE', 'FLAT', 'PERCENT'], default: 'NONE' },
      value: { type: Number, default: 0 },
      reason: String,
    },
    resultStatus: {
      type: String,
      enum: ['PENDING', 'PROMOTED', 'DETAINED', 'LEFT', 'PASSED_OUT'],
      default: 'PENDING',
    },
    teacherRemark: String,
  },
  { timestamps: true }
);
schema.index({ student: 1, academicYear: 1 }, { unique: true });
schema.index({ academicYear: 1, schoolClass: 1, section: 1 });

export default mongoose.model('Enrollment', schema);
