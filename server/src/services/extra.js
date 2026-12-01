import Activity from '../models/Activity.js';

export async function buildExtraView(studentId) {
  const items = await Activity.find({ student: studentId })
    .populate('academicYear', 'name startYear')
    .sort({ activityDate: -1, createdAt: -1 })
    .lean();

  const count = (keyFn) => {
    const m = new Map();
    items.forEach((a) => m.set(keyFn(a), (m.get(keyFn(a)) || 0) + 1));
    return [...m.entries()].map(([name, value]) => ({ name, value }));
  };
  const isWin = (a) => /winner|first|gold|1st|champion|captain|rank/i.test(a.result || '');

  return {
    items,
    byCategory: count((a) => a.category),
    byLevel: count((a) => a.level),
    wins: items.filter(isWin).length,
    timeline: count((a) => a.academicYear?.name || 'Unknown').sort((a, b) => a.name.localeCompare(b.name)),
  };
}
