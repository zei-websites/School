import AcademicYear from '../models/AcademicYear.js';
import Setting from '../models/Setting.js';
import { ApiError } from '../utils/http.js';

export async function getSettings() {
  return Setting.findOneAndUpdate({ key: 'general' }, { $setOnInsert: { key: 'general' } }, { upsert: true, new: true }).lean();
}

export async function resolveYear(req) {
  const id = req.query?.year;
  const year = id ? await AcademicYear.findById(id) : await AcademicYear.findOne({ isActive: true });
  if (!year) throw new ApiError(404, id ? 'Academic year not found' : 'No active academic year. Create and activate one in Settings.');
  return year;
}

export const assertUnlocked = (year) => {
  if (year.isLocked) throw new ApiError(423, `Academic year ${year.name} is locked and cannot be changed`);
};
