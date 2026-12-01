import { useState } from 'react';
import { api } from '../../api/client.js';
import { useMeta } from '../../context/MetaContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Button from '../../components/ui/Button.jsx';
import Field from '../../components/ui/Field.jsx';
import { toInputDate } from '../../utils/format.js';

const blank = {
  fullName: '', dob: '', gender: 'MALE', bloodGroup: '', religion: '', category: '', aadhaarNo: '',
  fatherName: '', fatherOcc: '', motherName: '', motherOcc: '', guardianName: '',
  phone: '', whatsapp: '', email: '', currentAddress: '', permanentAddress: '',
  admissionDate: toInputDate(new Date()), previousSchool: '', previousTcNo: '', emergencyContact: '', medicalNotes: '', status: 'ACTIVE',
  classId: '', section: '', usesTransport: false, discType: 'NONE', discValue: 0, discReason: '',
};

const fromStudent = (s) => ({
  ...blank, ...s,
  dob: toInputDate(s.dob), admissionDate: toInputDate(s.admissionDate), category: s.category || '',
  fatherName: s.father?.name || '', fatherOcc: s.father?.occupation || '', motherName: s.mother?.name || '', motherOcc: s.mother?.occupation || '',
});

function toPayload(f) {
  const p = {
    fullName: f.fullName, dob: f.dob, gender: f.gender, bloodGroup: f.bloodGroup, religion: f.religion, aadhaarNo: f.aadhaarNo,
    father: { name: f.fatherName, occupation: f.fatherOcc }, mother: { name: f.motherName, occupation: f.motherOcc },
    guardianName: f.guardianName, phone: f.phone, whatsapp: f.whatsapp, email: f.email,
    currentAddress: f.currentAddress, permanentAddress: f.permanentAddress, previousSchool: f.previousSchool,
    previousTcNo: f.previousTcNo, emergencyContact: f.emergencyContact, medicalNotes: f.medicalNotes,
  };
  if (f.category) p.category = f.category;
  if (f.admissionDate) p.admissionDate = f.admissionDate;
  return p;
}

// mode = 'create' (admission: personal + class + fee options) or 'edit' (personal details only, Dean)
export default function StudentFormModal({ mode, student, onClose, onSaved }) {
  const { classes } = useMeta();
  const toast = useToast();
  const [f, setF] = useState(mode === 'edit' ? fromStudent(student) : blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const cls = classes.find((c) => c._id === f.classId);

  const pickClass = (e) => {
    const c = classes.find((x) => x._id === e.target.value);
    setF((s) => ({ ...s, classId: e.target.value, section: c ? c.sections[0] : '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      let res;
      if (mode === 'edit') {
        res = await api(`/students/${student._id}`, { method: 'PUT', body: { ...toPayload(f), status: f.status } });
        toast.success('Student details updated');
      } else {
        if (!f.classId) throw new Error('Please select a class');
        res = await api('/students', {
          method: 'POST',
          body: {
            ...toPayload(f), classId: f.classId, section: f.section, usesTransport: f.usesTransport,
            discount: { type: f.discType, value: Number(f.discValue) || 0, reason: f.discReason },
          },
        });
        toast.success(`Student admitted. Admission no. ${res.admissionNo}`);
      }
      onSaved(res);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const text = (k, label, extra = {}) => <Field label={label} required={extra.required}><input value={f[k] ?? ''} onChange={set(k)} {...extra} /></Field>;

  return (
    <Modal wide title={mode === 'edit' ? 'Edit personal details' : 'New admission'} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" form="student-form" disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></>}>
      <form id="student-form" onSubmit={submit}>
        <div className="form-section">Basic details</div>
        <div className="form-grid">
          {text('fullName', 'Full name', { required: true })}
          {text('dob', 'Date of birth', { type: 'date', required: true })}
          <Field label="Gender" required><select value={f.gender} onChange={set('gender')}><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></select></Field>
          {text('bloodGroup', 'Blood group')}
          {text('religion', 'Religion')}
          <Field label="Category"><select value={f.category} onChange={set('category')}><option value="">Not specified</option>{['GENERAL', 'OBC', 'SC', 'ST', 'OTHER'].map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
          {text('aadhaarNo', 'Aadhaar number', { maxLength: 12, placeholder: '12 digits (optional)' })}
        </div>
        <div className="form-section">Family</div>
        <div className="form-grid">
          {text('fatherName', "Father's name")}{text('fatherOcc', "Father's occupation")}
          {text('motherName', "Mother's name")}{text('motherOcc', "Mother's occupation")}
          {text('guardianName', 'Guardian name (if no parents)')}
        </div>
        <div className="form-section">Contact and address</div>
        <div className="form-grid">
          {text('phone', 'Primary phone', { required: true })}{text('whatsapp', 'WhatsApp number')}
          {text('email', 'Email', { type: 'email' })}{text('emergencyContact', 'Emergency contact')}
          {text('currentAddress', 'Current address')}{text('permanentAddress', 'Permanent address')}
        </div>
        <div className="form-section">Admission</div>
        <div className="form-grid">
          {text('admissionDate', 'Admission date', { type: 'date' })}
          {text('previousSchool', 'Previous school')}{text('previousTcNo', 'Previous TC number')}
          {text('medicalNotes', 'Medical problem / allergy')}
          {mode === 'edit' && (
            <Field label="Status"><select value={f.status} onChange={set('status')}>{['ACTIVE', 'LEFT', 'TC_ISSUED', 'PASSED_OUT'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></Field>
          )}
        </div>
        {mode === 'create' && (
          <>
            <div className="form-section">Class and fees (fee is set automatically from the class fee structure)</div>
            <div className="form-grid">
              <Field label="Class" required><select value={f.classId} onChange={pickClass} required><option value="">Select class</option>{classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field>
              {cls && cls.sections.length > 1 && <Field label="Section"><select value={f.section} onChange={set('section')}>{cls.sections.map((s) => <option key={s}>{s}</option>)}</select></Field>}
              <Field label="Transport"><label className="check"><input type="checkbox" checked={f.usesTransport} onChange={set('usesTransport')} /> Student will use school transport</label></Field>
              <Field label="Discount"><select value={f.discType} onChange={set('discType')}><option value="NONE">No discount</option><option value="PERCENT">Percentage (%)</option><option value="FLAT">Flat amount per month</option></select></Field>
              {f.discType !== 'NONE' && <>{text('discValue', 'Discount value', { type: 'number', min: 0 })}{text('discReason', 'Reason (sibling, scholarship...)')}</>}
            </div>
          </>
        )}
        {error && <div className="alert error" style={{ marginTop: '1rem' }}>{error}</div>}
      </form>
    </Modal>
  );
}
