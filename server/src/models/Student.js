import mongoose from 'mongoose';

const person = { name: String, occupation: String };

const schema = new mongoose.Schema(
  {
    admissionNo: { type: String, unique: true },
    fullName: { type: String, required: true, trim: true },
    dob: { type: Date, required: true },
    gender: { type: String, enum: ['MALE', 'FEMALE', 'OTHER'], required: true },
    photoUrl: String,
    bloodGroup: String,
    religion: String,
    category: { type: String, enum: ['GENERAL', 'OBC', 'SC', 'ST', 'OTHER'] },
    aadhaarNo: String,
    father: person,
    mother: person,
    guardianName: String,
    phone: { type: String, required: true },
    whatsapp: String,
    email: String,
    currentAddress: String,
    permanentAddress: String,
    admissionDate: { type: Date, default: Date.now },
    previousSchool: String,
    previousTcNo: String,
    status: { type: String, enum: ['ACTIVE', 'LEFT', 'TC_ISSUED', 'PASSED_OUT'], default: 'ACTIVE' },
    emergencyContact: String,
    medicalNotes: String,
    siblings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  },
  { timestamps: true }
);

export default mongoose.model('Student', schema);
