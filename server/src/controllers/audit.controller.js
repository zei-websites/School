import AuditLog from '../models/AuditLog.js';
import { asyncHandler, pageParams } from '../utils/http.js';

export const listAudit = asyncHandler(async (req, res) => {
  const { entity, action, user, from, to } = req.query;
  const { page, limit, skip } = pageParams(req.query, 30);
  const filter = {};
  if (entity) filter.entity = entity;
  if (action) filter.action = action;
  if (user) filter.user = user;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00+05:30`);
    if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999+05:30`);
  }
  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});
