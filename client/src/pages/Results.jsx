import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useMyClasses } from '../hooks/useMyClasses.js';
import { ROLES } from '../config/constants.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Field from '../components/ui/Field.jsx';
import Badge from '../components/ui/Badge.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Tabs from '../components/ui/Tabs.jsx';
import ClassSectionSelect from '../components/ui/ClassSectionSelect.jsx';
import { Async, Empty } from '../components/ui/State.jsx';

function TopFive({ rows }) {
  if (!rows.length) return <Empty text="No marks entered yet." />;
  return (
    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(11rem, 1fr))' }}>
      {rows.map((r) => (
        <div key={r.enrollmentId} className="card" style={{ background: r.rank === 1 ? 'var(--accent-soft)' : undefined, textAlign: 'center' }}>
          <div className={`rank ${r.rank === 1 ? 'r1' : r.rank === 2 ? 'r2' : ''}`} style={{ margin: '0 auto 0.75rem' }}>{r.rank}</div>
          <div style={{ display: 'grid', placeItems: 'center', marginBottom: '0.625rem' }}><Avatar name={r.name} src={r.photoUrl} /></div>
          <strong>{r.name}</strong>
          <div className="muted small">{r.className}{r.section ? ` - ${r.section}` : ''}</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent)', marginTop: '0.375rem' }}>{r.percentage}%</div>
          <div className="muted small">{r.total}/{r.max} marks</div>
        </div>
      ))}
    </div>
  );
}

export default function Results() {
  const { user } = useAuth();
  const { activeYear } = useMeta();
  const nav = useNavigate();
  const { classes } = useMyClasses();
  const isDean = user.role === ROLES.DEAN;
  const [scope, setScope] = useState('class');
  const [sel, setSel] = useState({ classId: '', section: '', exam: 'overall' });
  const { data: exams } = useApi('/settings/exams', { year: activeYear?._id }, { enabled: !!activeYear });
  const cls = classes.find((c) => c._id === sel.classId);
  const section = cls && cls.sections.length === 1 ? cls.sections[0] : sel.section;

  const classRes = useApi('/academics/results', { class: sel.classId, section, exam: sel.exam }, { enabled: scope === 'class' && !!sel.classId });
  const schoolRes = useApi('/academics/top/school', { exam: sel.exam }, { enabled: scope === 'school' });
  const active = scope === 'class' ? classRes : schoolRes;
  const rows = active.data?.rows || [];

  return (
    <>
      <PageHeader title="Results and Top 5" subtitle="Ranks use percentage first, then total marks. Equal percentage shares the same rank." />
      {isDean && <Tabs value={scope} onChange={setScope} tabs={[{ value: 'class', label: 'Class-wise' }, { value: 'school', label: 'School Top 5' }]} />}
      <Card>
        <div className="filters" style={{ marginBottom: 0 }}>
          {scope === 'class' && <ClassSectionSelect classes={classes} classId={sel.classId} section={sel.section} onChange={(v) => setSel({ ...sel, ...v })} requiredClass />}
          <Field label="Exam"><select value={sel.exam} onChange={(e) => setSel({ ...sel, exam: e.target.value })}><option value="overall">Overall (all exams)</option>{(exams || []).map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}</select></Field>
        </div>
      </Card>
      <div className="mt" />
      {scope === 'class' && !sel.classId ? <Empty text="Select a class to see results." /> : (
        <Async loading={active.loading} error={active.error} reload={active.reload}>
          <Card title={scope === 'school' ? 'Top 5 students in the school' : 'Top 5'}><TopFive rows={rows.slice(0, 5)} /></Card>
          {scope === 'class' && rows.length > 0 && (
            <Card flush title="Full result list" className="mt">
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Rank</th><th>Student</th><th>Section</th><th>Roll</th><th className="num">Total</th><th className="num">Percentage</th><th>Grade</th><th>Result</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.enrollmentId} className="clickable" onClick={() => nav(`/students/${r.studentId}`)}>
                        <td><strong>{r.rank}</strong></td><td>{r.name}</td><td>{r.section}</td><td>{r.rollNo}</td>
                        <td className="num">{r.total}/{r.max}</td><td className="num">{r.percentage}%</td><td><Badge tone="blue">{r.grade}</Badge></td>
                        <td><Badge tone={r.passed ? 'green' : 'red'}>{r.passed ? 'Pass' : 'Fail'}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </Async>
      )}
    </>
  );
}
