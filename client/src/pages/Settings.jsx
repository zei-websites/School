import { useState } from 'react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Tabs from '../components/ui/Tabs.jsx';
import General from './settings/General.jsx';
import Years from './settings/Years.jsx';
import Classes from './settings/Classes.jsx';
import FeeStructures from './settings/FeeStructures.jsx';
import Subjects from './settings/Subjects.jsx';
import Exams from './settings/Exams.jsx';
import Assignments from './settings/Assignments.jsx';

const TABS = [
  { value: 'general', label: 'General and fees', el: <General /> },
  { value: 'years', label: 'Academic years', el: <Years /> },
  { value: 'classes', label: 'Classes and sections', el: <Classes /> },
  { value: 'fees', label: 'Fee structure', el: <FeeStructures /> },
  { value: 'subjects', label: 'Subjects', el: <Subjects /> },
  { value: 'exams', label: 'Exams', el: <Exams /> },
  { value: 'teachers', label: 'Class teachers', el: <Assignments /> },
];

export default function Settings() {
  const [tab, setTab] = useState('general');
  return (
    <>
      <PageHeader title="Settings" subtitle="Everything the system uses to set fees, classes and exams automatically." />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {TABS.find((t) => t.value === tab).el}
    </>
  );
}
