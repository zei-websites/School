import ClassAssignment from '../models/ClassAssignment.js';
import { ROLES } from './constants.js';

// null  => no restriction (Dean, Accounts, PT teacher)
// array => class teacher is limited to these class+section pairs
export async function teacherScopes(user, yearId) {
  if (user.role !== ROLES.CLASS_TEACHER) return null;
  const rows = await ClassAssignment.find({ teacher: user._id, academicYear: yearId }).lean();
  return rows.map((r) => ({ schoolClass: r.schoolClass, section: r.section }));
}

export const inScopes = (enrollment, scopes) =>
  scopes === null ||
  scopes.some((s) => String(s.schoolClass) === String(enrollment.schoolClass) && s.section === enrollment.section);

export const scopeFilter = (scopes) => {
  if (scopes === null || scopes === undefined) return {};
  if (!scopes.length) return { _id: null };
  return { $or: scopes.map((s) => ({ schoolClass: s.schoolClass, section: s.section })) };
};
