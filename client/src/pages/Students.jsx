import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { ROLES } from '../config/constants.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import Field from '../components/ui/Field.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Badge from '../components/ui/Badge.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import ClassSectionSelect from '../components/ui/ClassSectionSelect.jsx';
import { Async, Empty } from '../components/ui/State.jsx';
import StudentFormModal from './student/StudentFormModal.jsx';
import { classLabel } from '../utils/format.js';

export default function Students() {
  const { user } = useAuth();
  const { classes } = useMeta();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [filter, setFilter] = useState({ classId: '', section: '' });
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const dq = useDebounce(q);

  useEffect(() => { setQ(params.get('q') || ''); }, [params]);
  useEffect(() => { setPage(1); }, [dq, filter]);

  const { data, loading, error, reload } = useApi('/students', { q: dq, classId: filter.classId, section: filter.section, page, limit: 25 });
  const multi = (id) => (classes.find((c) => c._id === id)?.sections.length || 0) > 1;

  return (
    <>
      <PageHeader
        title="Students"
        subtitle={data ? `${data.total} student(s) in ${data.year.name}` : ' '}
        actions={user.role === ROLES.DEAN && <Button icon={Plus} onClick={() => setAdding(true)}>Add student</Button>}
      />
      <Card flush>
        <div className="filters" style={{ padding: '1.25rem 1.25rem 0' }}>
          <Field label="Search"><input value={q} onChange={(e) => { setQ(e.target.value); if (params.get('q')) setParams({}); }} placeholder="Name or admission no." /></Field>
          <ClassSectionSelect classId={filter.classId} section={filter.section} onChange={setFilter} />
        </div>
        <Async loading={loading} error={error} reload={reload}>
          {data && (data.items.length === 0 ? <Empty text="No students found." /> : (
            <>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Student</th><th>Admission no.</th><th>Class</th><th>Roll</th><th>Transport</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.items.map((s) => (
                      <tr key={s.enrollmentId} className="clickable" onClick={() => nav(`/students/${s.studentId}`)}>
                        <td><div className="row" style={{ flexWrap: 'nowrap' }}><Avatar name={s.name} src={s.photoUrl} /><strong>{s.name}</strong></div></td>
                        <td>{s.admissionNo}</td>
                        <td>{classLabel(s.className, s.section, multi(s.classId))}</td>
                        <td>{s.rollNo}</td>
                        <td>{s.usesTransport ? <Badge tone="blue">Yes</Badge> : <span className="muted">No</span>}</td>
                        <td><Badge status={s.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={setPage} />
            </>
          ))}
        </Async>
      </Card>
      {adding && <StudentFormModal mode="create" onClose={() => setAdding(false)} onSaved={(r) => { setAdding(false); r?.studentId ? nav(`/students/${r.studentId}`) : reload(); }} />}
    </>
  );
}
