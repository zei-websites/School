import { useMemo } from 'react';
import { useApi } from './useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { ROLES } from '../config/constants.js';

// Dean: every class. Class teacher: only the classes and sections assigned to them.
export function useMyClasses() {
  const { user } = useAuth();
  const { classes, activeYear } = useMeta();
  const isTeacher = user.role === ROLES.CLASS_TEACHER;
  const { data, loading } = useApi('/settings/assignments', { year: activeYear?._id }, { enabled: isTeacher && !!activeYear });
  const list = useMemo(() => {
    if (!isTeacher) return classes;
    const mine = (data || []).filter((a) => a.teacher?._id === user.id);
    return classes
      .filter((c) => mine.some((a) => a.schoolClass?._id === c._id))
      .map((c) => ({ ...c, sections: mine.filter((a) => a.schoolClass._id === c._id).map((a) => a.section).sort() }));
  }, [isTeacher, classes, data, user.id]);
  return { classes: list, loading: isTeacher && loading };
}
