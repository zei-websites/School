import { LayoutDashboard, GraduationCap, Receipt, AlertTriangle, PenLine, Trophy, Medal, TrendingUp, Settings, Users, ScrollText, CalendarCheck } from 'lucide-react';
import { ROLES as R } from './constants.js';

export const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: [R.DEAN, R.ACCOUNTS, R.CLASS_TEACHER, R.PT_TEACHER], end: true },
  { to: '/students', label: 'Students', icon: GraduationCap, roles: [R.DEAN, R.ACCOUNTS, R.CLASS_TEACHER, R.PT_TEACHER] },
  { to: '/daybook', label: 'Day Book', icon: Receipt, roles: [R.DEAN, R.ACCOUNTS] },
  { to: '/defaulters', label: 'Defaulters', icon: AlertTriangle, roles: [R.DEAN, R.ACCOUNTS] },
  { to: '/attendance', label: 'Attendance', icon: CalendarCheck, roles: [R.DEAN, R.CLASS_TEACHER] },
  { to: '/marks', label: 'Marks Entry', icon: PenLine, roles: [R.DEAN, R.CLASS_TEACHER] },
  { to: '/results', label: 'Results & Top 5', icon: Trophy, roles: [R.DEAN, R.CLASS_TEACHER] },
  { to: '/activities', label: 'Extra-Curricular', icon: Medal, roles: [R.DEAN, R.PT_TEACHER] },
  { to: '/promotion', label: 'Promotion', icon: TrendingUp, roles: [R.DEAN] },
  { to: '/settings', label: 'Settings', icon: Settings, roles: [R.DEAN] },
  { to: '/users', label: 'Users', icon: Users, roles: [R.DEAN] },
  { to: '/audit', label: 'Audit Log', icon: ScrollText, roles: [R.DEAN] },
];
