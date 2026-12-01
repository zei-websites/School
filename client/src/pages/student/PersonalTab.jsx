import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { api } from '../../api/client.js';
import { useMeta } from '../../context/MetaContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Card from '../../components/ui/Card.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import Badge from '../../components/ui/Badge.jsx';
import StudentFormModal from './StudentFormModal.jsx';
import { fmtDate, label } from '../../utils/format.js';

const Item = ({ t, children }) => <div><dt>{t}</dt><dd>{children || '-'}</dd></div>;

export default function PersonalTab({ data, reload }) {
  const { classById } = useMeta();
  const toast = useToast();
  const s = data.personal;
  const enr = data.enrollment;
  const cls = classById(enr.schoolClass);
  const [editing, setEditing] = useState(false);
  const [section, setSection] = useState(enr.section);
  const [busy, setBusy] = useState(false);
  const locked = data.basic.year.isLocked;

  const saveEnrollment = async (body) => {
    setBusy(true);
    try {
      const r = await api(`/students/enrollments/${enr._id}`, { method: 'PATCH', body });
      toast.success(body.usesTransport !== undefined ? `Transport updated for ${r.updatedMonths} unpaid month(s)` : 'Section updated');
      reload();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="stack">
      <Card title="Personal details" actions={<Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditing(true)}>Edit</Button>}>
        <dl className="kv">
          <Item t="Date of birth">{fmtDate(s.dob)}</Item>
          <Item t="Gender">{label(s.gender)}</Item>
          <Item t="Blood group">{s.bloodGroup}</Item>
          <Item t="Religion">{s.religion}</Item>
          <Item t="Category">{s.category}</Item>
          <Item t="Aadhaar">{s.aadhaarNo}</Item>
          <Item t="Father">{[s.father?.name, s.father?.occupation].filter(Boolean).join(' - ')}</Item>
          <Item t="Mother">{[s.mother?.name, s.mother?.occupation].filter(Boolean).join(' - ')}</Item>
          <Item t="Guardian">{s.guardianName}</Item>
          <Item t="Phone">{s.phone}</Item>
          <Item t="WhatsApp">{s.whatsapp}</Item>
          <Item t="Email">{s.email}</Item>
          <Item t="Emergency contact">{s.emergencyContact}</Item>
          <Item t="Current address">{s.currentAddress}</Item>
          <Item t="Permanent address">{s.permanentAddress}</Item>
          <Item t="Admission date">{fmtDate(s.admissionDate)}</Item>
          <Item t="Previous school">{s.previousSchool}</Item>
          <Item t="Previous TC no.">{s.previousTcNo}</Item>
          <Item t="Medical notes">{s.medicalNotes}</Item>
          <Item t="Status"><Badge status={s.status} /></Item>
        </dl>
      </Card>
      <Card title="Enrollment for this year">
        <div className="form-grid" style={{ alignItems: 'end' }}>
          {cls?.sections.length > 1 && (
            <Field label="Section">
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <select value={section} onChange={(e) => setSection(e.target.value)} disabled={locked}>{cls.sections.map((x) => <option key={x}>{x}</option>)}</select>
                <Button size="sm" disabled={busy || locked || section === enr.section} onClick={() => saveEnrollment({ section })}>Save</Button>
              </div>
            </Field>
          )}
          <Field label="School transport" hint="Changing this only affects months that are not paid yet.">
            <label className="check"><input type="checkbox" checked={enr.usesTransport} disabled={busy || locked} onChange={(e) => saveEnrollment({ usesTransport: e.target.checked })} /> Uses school transport</label>
          </Field>
        </div>
      </Card>
      {editing && <StudentFormModal mode="edit" student={s} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload(); }} />}
    </div>
  );
}
