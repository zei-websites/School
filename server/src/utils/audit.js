import AuditLog from '../models/AuditLog.js';

export async function logAudit(req, { action, entity, entityId, before, after, reason, meta }) {
  try {
    await AuditLog.create({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action,
      entity,
      entityId: entityId ? String(entityId) : undefined,
      before,
      after,
      reason,
      meta,
      ip: req.ip,
    });
  } catch (err) {
    console.error('Audit log failed:', err.message);
  }
}
