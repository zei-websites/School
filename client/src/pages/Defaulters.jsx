import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import ClassSectionSelect from '../components/ui/ClassSectionSelect.jsx';
import { Async, Empty } from '../components/ui/State.jsx';
import { money } from '../utils/format.js';

export default function Defaulters() {
  const nav = useNavigate();
  const [f, setF] = useState({ classId: '', section: '' });
  const { data, loading, error, reload } = useApi('/fees/defaulters', { class: f.classId, section: f.section, limit: 200 });
  return (
    <>
      <PageHeader title="Fee defaulters" subtitle={data ? `${data.totalDefaulters} student(s) with overdue fees` : ' '} />
      <Card flush>
        <div className="filters" style={{ padding: '1.25rem 1.25rem 0' }}><ClassSectionSelect classId={f.classId} section={f.section} onChange={setF} /></div>
        <Async loading={loading} error={error} reload={reload}>
          {data && (data.rows.length === 0 ? <Empty text="No overdue fees. Great!" /> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Student</th><th>Class</th><th>Phone</th><th className="num">Months overdue</th><th className="num">Total due (with fine)</th></tr></thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.enrollmentId} className="clickable" onClick={() => nav(`/students/${r.studentId}`)}>
                      <td><div className="row" style={{ flexWrap: 'nowrap' }}><Avatar name={r.name} size="sm" /><div><strong>{r.name}</strong><div className="muted small">{r.admissionNo}</div></div></div></td>
                      <td>{r.className}{r.section ? ` - ${r.section}` : ''}</td><td>{r.phone}</td>
                      <td className="num">{r.monthsOverdue}</td><td className="num"><strong style={{ color: 'var(--danger)' }}>{money(r.totalDue)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </Async>
      </Card>
    </>
  );
}
