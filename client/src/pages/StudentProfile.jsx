import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import Card from '../components/ui/Card.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Badge from '../components/ui/Badge.jsx';
import Tabs from '../components/ui/Tabs.jsx';
import { Async } from '../components/ui/State.jsx';
import PersonalTab from './student/PersonalTab.jsx';
import AccountsTab from './student/AccountsTab.jsx';
import AcademicTab from './student/AcademicTab.jsx';
import ExtraTab from './student/ExtraTab.jsx';
import { classLabel } from '../utils/format.js';

export default function StudentProfile() {
  const { id } = useParams();
  const [year, setYear] = useState('');
  const [tab, setTab] = useState(null);
  const { data: d, loading, error, reload } = useApi(`/students/${id}/profile`, { year });

  // Each role only receives the sections it may see, so tabs are built from what came back
  const tabs = d ? [
    d.personal && { value: 'personal', label: 'Personal' },
    d.accounts && { value: 'accounts', label: 'Accounts' },
    d.academics && { value: 'academic', label: 'Academic' },
    d.extra && { value: 'extra', label: 'Extra-Curricular' },
  ].filter(Boolean) : [];
  useEffect(() => { if (tabs.length && !tabs.find((t) => t.value === tab)) setTab(tabs[0].value); }, [d]); // eslint-disable-line

  const b = d?.basic;
  return (
    <>
      <p className="mt" style={{ marginBottom: '1rem' }}><Link to="/students" className="link-btn row" style={{ display: 'inline-flex', gap: '0.375rem' }}><ArrowLeft style={{ width: '1rem', height: '1rem' }} /> Back to students</Link></p>
      <Async loading={loading && !d} error={error} reload={reload}>
        {d && (
          <>
            <Card className="mt">
              <div className="row" style={{ gap: '1.5rem', alignItems: 'center' }}>
                <Avatar name={b.fullName} src={b.photoUrl} size="lg" />
                <div style={{ flex: 1, minWidth: '12rem' }}>
                  <h1>{b.fullName}</h1>
                  <p className="muted">{classLabel(b.className, b.section, b.classSections > 1)} · Roll no. {b.rollNo} · Admission no. {b.admissionNo}</p>
                  <div className="row" style={{ marginTop: '0.625rem' }}>
                    <Badge status={b.status} />
                    {b.resultStatus !== 'PENDING' && <Badge status={b.resultStatus} />}
                    {b.year.isLocked && <Badge tone="yellow">Year locked (read only)</Badge>}
                  </div>
                </div>
                {d.years.length > 1 && (
                  <div className="field" style={{ minWidth: '11rem' }}>
                    <label>Academic year</label>
                    <select value={year || b.year._id} onChange={(e) => setYear(e.target.value)}>
                      {d.years.map((y) => <option key={y.yearId} value={y.yearId}>{y.name}</option>)}
                    </select>
                  </div>
                )}
              </div>
            </Card>
            <div className="mt" />
            {tabs.length > 1 && <Tabs tabs={tabs} value={tab} onChange={setTab} />}
            {tab === 'personal' && d.personal && <PersonalTab data={d} reload={reload} />}
            {tab === 'accounts' && d.accounts && <AccountsTab data={d} reload={reload} />}
            {tab === 'academic' && d.academics && <AcademicTab data={d} reload={reload} />}
            {tab === 'extra' && d.extra && <ExtraTab data={d} reload={reload} />}
          </>
        )}
      </Async>
    </>
  );
}
