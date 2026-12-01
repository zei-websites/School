import { useAuth } from '../context/AuthContext.jsx';
import { ROLES } from '../config/constants.js';
import DeanDashboard from './dashboards/DeanDashboard.jsx';
import AccountsDashboard from './dashboards/AccountsDashboard.jsx';
import TeacherHome from './dashboards/TeacherHome.jsx';

export default function Home() {
  const { user } = useAuth();
  if (user.role === ROLES.DEAN) return <DeanDashboard />;
  if (user.role === ROLES.ACCOUNTS) return <AccountsDashboard />;
  return <TeacherHome />;
}
