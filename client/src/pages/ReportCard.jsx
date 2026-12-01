import { useParams, useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import { useApi } from '../hooks/useApi.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Badge from '../components/ui/Badge.jsx';
import { Async } from '../components/ui/State.jsx';
import { fmtDate } from '../utils/format.js';

export default function ReportCard() {
  const { enrollmentId } = useParams();
  const nav = useNavigate();
  const { data: r, loading, error, reload } = useApi(`/academics/report-card/${enrollmentId}`);
  return (
    <>
      <PageHeader title="Report card" actions={<><Button variant="ghost" icon={ArrowLeft} onClick={() => nav(-1)}>Back</Button><Button icon={Printer} onClick={() => window.print()}>Print</Button></>} />
      <Async loading={loading} error={error} reload={reload}>
        {r && (
          <div className="print-area card" style={{ maxWidth: '58rem', padding: '2rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
              <h1>{r.schoolName}</h1>
              <p>Report card - Academic year {r.year}</p>
            </div>
            <div className="grid cols-2 small" style={{ marginBottom: '1.25rem' }}>
              <div><strong>Name:</strong> {r.student.name}</div><div><strong>Admission no:</strong> {r.student.admissionNo}</div>
              <div><strong>Class:</strong> {r.className}{r.section ? ` - ${r.section}` : ''}</div><div><strong>Roll no:</strong> {r.rollNo}</div>
              <div><strong>Date of birth:</strong> {fmtDate(r.student.dob)}</div><div><strong>Parents:</strong> {[r.student.father, r.student.mother].filter(Boolean).join(' / ') || '-'}</div>
            </div>
            <div className="table-wrap" style={{ maxHeight: 'none' }}>
              <table>
                <thead><tr><th>Subject</th>{r.exams.map((e) => <th key={e.name} className="num">{e.name} ({e.maxMarks})</th>)}</tr></thead>
                <tbody>
                  {r.rows.map((row) => (
                    <tr key={row.subject}><td>{row.subject}</td>{row.marks.map((m, i) => <td key={i} className="num">{m ? m.obtained : '-'}</td>)}</tr>
                  ))}
                  <tr className="total"><td>Total</td>{r.examTotals.map((t) => <td key={t.exam} className="num">{t.max ? `${t.obtained}/${t.max}` : '-'}</td>)}</tr>
                  <tr><td>Percentage</td>{r.examTotals.map((t) => <td key={t.exam} className="num">{t.percentage === null ? '-' : `${t.percentage}%`}</td>)}</tr>
                  <tr><td>Grade</td>{r.examTotals.map((t) => <td key={t.exam} className="num">{t.grade || '-'}</td>)}</tr>
                  <tr><td>Rank in class</td>{r.examTotals.map((t) => <td key={t.exam} className="num">{r.ranks[t.exam] ?? '-'}</td>)}</tr>
                </tbody>
              </table>
            </div>
            <p style={{ marginTop: '1.25rem' }}><strong>Class teacher remark:</strong> {r.remark || '-'}</p>
            <p style={{ marginTop: '0.5rem' }}><strong>Result:</strong> <Badge status={r.resultStatus} /></p>
            <div className="row-between" style={{ marginTop: '3rem' }}><span>Class teacher signature</span><span>Principal signature</span></div>
          </div>
        )}
      </Async>
    </>
  );
}
