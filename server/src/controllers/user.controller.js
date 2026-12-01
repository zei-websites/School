import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/http.js';
import { publicUser } from './auth.controller.js';

export const listUsers = asyncHandler(async (req, res) => {
  const filter = req.query.role ? { role: req.query.role } : {};
  const users = await User.find(filter).sort({ name: 1 }).lean();
  res.json(users.map((u) => ({ ...publicUser({ ...u, _id: u._id }), isActive: u.isActive, lastLoginAt: u.lastLoginAt })));
});

export const createUser = asyncHandler(async (req, res) => {
  const { password, ...rest } = req.body;
  const user = await User.create({ ...rest, passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).json(publicUser(user));
});

export const updateUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id) && (req.body.isActive === false || (req.body.role && req.body.role !== req.user.role))) {
    throw new ApiError(400, 'You cannot disable or change the role of your own account');
  }
  const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ ...publicUser(user), isActive: user.isActive });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  user.failedLogins = 0;
  user.lockUntil = undefined;
  await user.save();
  res.json({ message: 'Password reset successfully' });
});
