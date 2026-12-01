import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: String,
    role: String,
    action: { type: String, required: true }, // PAYMENT_CREATED, MARKS_UPDATED ...
    entity: { type: String, required: true }, // FEES | MARKS | PROMOTION
    entityId: String,
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed,
    reason: String,
    meta: mongoose.Schema.Types.Mixed,
    ip: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
schema.index({ createdAt: -1 });
schema.index({ entity: 1, createdAt: -1 });

export default mongoose.model('AuditLog', schema);
