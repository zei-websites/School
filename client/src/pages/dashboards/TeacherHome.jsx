import { Link } from 'react-router-dom';
import { GraduationCap, PenLine, Trophy, Medal, CalendarCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMeta } from '../../context/MetaContext.jsx';
import { ROLES } from '../../config/constants.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Card from '../../components/ui/Card.jsx';
import { useApi } from '../../hooks/useApi.js';

export default function TeacherHome() {
  const { user } = useAuth();
  const { activeYear } = useMeta();
  const isClassTeacher = user.role === ROLES.CLASS_TEACHER;
  const { data: assignments } = useApi('/settings/assignments', { year: activeYear?._id }, { enabled: isClassTeacher && !!activeYear });
  const mine = (assignments || []).filter((a) => a.teacher?._id === user.id);
  const links = isClassTeacher
    ? [['/students', 'My students', GraduationCap], ['/attendance', 'Mark attendance', CalendarCheck], ['/marks', 'Enter marks', PenLine], ['/results', 'Results & Top 5', Trophy]]
    : [['/students', 'Find a student', GraduationCap], ['/activities', 'Extra-curricular entries', Medal]];
  return (
    <>
      <PageHeader title={`Welcome in, ${user.name.split(' ')[0]}`} subtitle={activeYear ? `Academic year ${activeYear.name}` : 'No active academic year'} />
      <div className="grid cols-3">
        {links.map(([to, text, Icon]) => (
          <Link key={to} to={to}><Card className="stat"><Icon style={{ width: '1.75rem', height: '1.75rem', color: 'var(--accent)' }} /><span className="value" style={{ fontSize: '1.125rem' }}>{text}</span></Card></Link>
        ))}
      </div>
      {isClassTeacher && (
        <Card title="Your classes" className="mt">
          {mine.length === 0 ? <p className="muted">No class is assigned to you yet. Please ask the Dean.</p> : (
            <div className="row">{mine.map((a) => <span key={a._id} className="badge green">{a.schoolClass?.name} - {a.section}</span>)}</div>
          )}
        </Card>
      )}
    </>
  );
}
