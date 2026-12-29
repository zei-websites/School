import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { api } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import { Empty } from '../../components/ui/State.jsx';
import LinesChart from '../../components/charts/LinesChart.jsx';
import BarsChart from '../../components/charts/BarsChart.jsx';
import AttendanceCard from './AttendanceCard.jsx';

export default function AcademicTab({ data, reload }) {
  const toast = useToast();
  const ac = data.academics;
  const locked = data.basic.year.isLocked;
  const [remark, setRemark] = useState(ac.remark || '');
  const [busy, setBusy] = useState(false);

  const saveRemark = async () => {
    setBusy(true);
    try { await api(`/academics/enrollments/${data.basic.enrollmentId}/remark`, { method: 'PATCH', body: { remark } }); toast.success('Remark saved'); reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="stack">
      <div className="row-between">
        <p className="muted">Charts are built from the marks entered by the class teacher.</p>
        <Link to={`/report-card/${data.basic.enrollmentId}`}><Button variant="ghost" icon={FileText}>Open report card</Button></Link>
      </div>
      <div className="grid cols-2">
        <Card title="Exam-wise progress (%)">
          {ac.examWise.length === 0 ? <Empty text="No marks entered yet." /> : (
            <LinesChart data={ac.examWise} xKey="exam" lines={[{ key: 'percentage', name: 'Student' }, { key: 'classAverage', name: 'Class average' }]} />
          )}
        </Card>
        <Card title={`Subject-wise marks${ac.subjectWise.exam ? ` (${ac.subjectWise.exam})` : ''} (%)`}>
          {ac.subjectWise.items.length === 0 ? <Empty text="No marks entered yet." /> : (
            <BarsChart data={ac.subjectWise.items} xKey="subject" bars={[{ key: 'percentage', name: 'Percentage' }]} highlightMax />
          )}
        </Card>
      </div>
      <Card title="Year-wise percentage">
        {ac.yearWise.length === 0 ? <Empty text="No previous results." /> : (
          <BarsChart small data={ac.yearWise} xKey="year" bars={[{ key: 'percentage', name: 'Overall %' }]} highlightMax />
        )}
      </Card>
      <AttendanceCard enrollmentId={data.basic.enrollmentId} />
      <Card title="Class teacher remark">
        <div className="field"><textarea value={remark} onChange={(e) => setRemark(e.target.value)} disabled={locked} placeholder="Write a remark for the report card" maxLength={500} /></div>
        <div style={{ marginTop: '0.75rem' }}><Button size="sm" onClick={saveRemark} disabled={busy || locked || remark === (ac.remark || '')}>Save remark</Button></div>
      </Card>
    </div>
  );
}
