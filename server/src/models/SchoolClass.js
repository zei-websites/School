import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true }, // e.g. Class 5
    order: { type: Number, required: true, unique: true }, // used for promotion (5 -> 6)
    sections: { type: [String], default: ['A'] }, // 1 or more sections
  },
  { timestamps: true }
);

export default mongoose.model('SchoolClass', schema);
