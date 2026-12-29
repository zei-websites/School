import { Routes, Route, Navigate } from 'react-router-dom';
import { RequireAuth, RequireRole } from './components/layout/RouteGuards.jsx';
import Layout from './components/layout/Layout.jsx';
import { ROLES as R } from './config/constants.js';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import Students from './pages/Students.jsx';
import StudentProfile from './pages/StudentProfile.jsx';
import DayBook from './pages/DayBook.jsx';
import Defaulters from './pages/Defaulters.jsx';
import MarksEntry from './pages/MarksEntry.jsx';
import Results from './pages/Results.jsx';
import ReportCard from './pages/ReportCard.jsx';
import Activities from './pages/Activities.jsx';
import Promotion from './pages/Promotion.jsx';
import Settings from './pages/Settings.jsx';
import Users from './pages/Users.jsx';
import AuditLog from './pages/AuditLog.jsx';
import Attendance from './pages/Attendance.jsx';

const only = (roles, el) => <RequireRole roles={roles}>{el}</RequireRole>;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<Home />} />
        <Route path="students" element={<Students />} />
        <Route path="students/:id" element={<StudentProfile />} />
        <Route path="daybook" element={only([R.DEAN, R.ACCOUNTS], <DayBook />)} />
        <Route path="defaulters" element={only([R.DEAN, R.ACCOUNTS], <Defaulters />)} />
        <Route path="attendance" element={only([R.DEAN, R.CLASS_TEACHER], <Attendance />)} />
        <Route path="marks" element={only([R.DEAN, R.CLASS_TEACHER], <MarksEntry />)} />
        <Route path="results" element={only([R.DEAN, R.CLASS_TEACHER], <Results />)} />
        <Route path="report-card/:enrollmentId" element={only([R.DEAN, R.CLASS_TEACHER], <ReportCard />)} />
        <Route path="activities" element={only([R.DEAN, R.PT_TEACHER], <Activities />)} />
        <Route path="promotion" element={only([R.DEAN], <Promotion />)} />
        <Route path="settings" element={only([R.DEAN], <Settings />)} />
        <Route path="users" element={only([R.DEAN], <Users />)} />
        <Route path="audit" element={only([R.DEAN], <AuditLog />)} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
