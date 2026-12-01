import Field from './Field.jsx';
import { useMeta } from '../../context/MetaContext.jsx';

// Class dropdown + Section dropdown. The section dropdown only appears when the class has more than one section.
export default function ClassSectionSelect({ classId, section, onChange, classes, allSections = true, requiredClass }) {
  const meta = useMeta();
  const list = classes || meta.classes;
  const cls = list.find((c) => c._id === classId);
  return (
    <>
      <Field label="Class" required={requiredClass}>
        <select value={classId || ''} onChange={(e) => onChange({ classId: e.target.value, section: '' })}>
          <option value="">Select class</option>
          {list.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
      </Field>
      {cls && cls.sections.length > 1 && (
        <Field label="Section">
          <select value={section || ''} onChange={(e) => onChange({ classId, section: e.target.value })}>
            {allSections && <option value="">All sections</option>}
            {!allSections && <option value="">Select section</option>}
            {cls.sections.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      )}
    </>
  );
}
