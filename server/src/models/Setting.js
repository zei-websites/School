import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    key: { type: String, default: 'general', unique: true },
    schoolName: { type: String, default: 'My School' },
    transportFee: { type: Number, default: 800 }, // fixed, per month
    dueDay: { type: Number, default: 10, min: 1, max: 28 }, // fee due day of every month
    passPercent: { type: Number, default: 33 },
    lateFine: {
      fixedAmount: { type: Number, default: 1500 }, // charged once when late
      perDay: { type: Number, default: 10 }, // added for every late day
      graceDays: { type: Number, default: 0 },
      maxCap: { type: Number, default: 0 }, // 0 = no cap
    },
    houses: { type: [String], default: ['Red', 'Blue', 'Green', 'Yellow'] },
  },
  { timestamps: true }
);

export default mongoose.model('Setting', schema);
