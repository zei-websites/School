import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    schoolClass: { type: mongoose.Schema.Types.ObjectId, ref: 'SchoolClass', required: true },
  },
  { timestamps: true }
);
schema.index({ name: 1, schoolClass: 1 }, { unique: true });

export default mongoose.model('Subject', schema);
