// Fills the database with FAKE demo data. Run:  npm run seed   (or npm run seed:reset to wipe first)
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import User from '../models/User.js';
import AcademicYear from '../models/AcademicYear.js';
import SchoolClass from '../models/SchoolClass.js';
import Setting from '../models/Setting.js';
import FeeStructure from '../models/FeeStructure.js';
import Subject from '../models/Subject.js';
import Exam from '../models/Exam.js';
import ClassAssignment from '../models/ClassAssignment.js';
import Student from '../models/Student.js';
import Enrollment from '../models/Enrollment.js';
import FeeLedger from '../models/FeeLedger.js';
import Payment from '../models/Payment.js';
import Mark from '../models/Mark.js';
import Activity from '../models/Activity.js';
import Counter from '../models/Counter.js';
import { buildLedgerDocs } from '../services/fees.js';
import { receiptNoFrom, admissionNoFrom } from '../utils/numbers.js';
import { round2 } from '../utils/http.js';

let seedState = 42;
const rnd = () => (seedState = (seedState * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const between = (a, b) => Math.floor(a + rnd() * (b - a + 1));
const oid = () => new mongoose.Types.ObjectId();

const FIRST_M = ['Aarav', 'Vivaan', 'Arjun', 'Rohan', 'Kabir', 'Ishaan', 'Aryan', 'Dev', 'Sahil', 'Rahul', 'Ayaan', 'Yash', 'Karan', 'Nikhil'];
const FIRST_F = ['Ananya', 'Diya', 'Saanvi', 'Priya', 'Riya', 'Meera', 'Kavya', 'Isha', 'Pooja', 'Sneha', 'Tanvi', 'Neha', 'Aditi', 'Simran'];
const LAST = ['Sharma', 'Das', 'Banerjee', 'Singh', 'Gupta', 'Mukherjee', 'Roy', 'Ghosh', 'Verma', 'Khan', 'Sen', 'Patel', 'Mondal', 'Yadav'];
const SECTIONS = [['A', 'B'], ['A'], ['A', 'B', 'C'], ['A', 'B'], ['A'], ['A', 'B'], ['A'], ['A', 'B']];

async function main() {
  await mongoose.connect(env.mongoUri);
  if ((await User.countDocuments()) > 0) {
    if (!process.argv.includes('--reset')) {
      console.log('Database already has data. Run "npm run seed:reset" to wipe it and re-create demo data.');
      return;
    }
    await mongoose.connection.dropDatabase();
    console.log('Old data removed.');
  }
  await Promise.all(mongoose.modelNames().map((n) => mongoose.model(n).init()));

  // ---- users ----
  const hash = (p) => bcrypt.hash(p, 10);
  const users = await User.insertMany([
    { name: 'Dean Admin', email: 'dean@school.test', role: 'DEAN', passwordHash: await hash('Dean@12345') },
    { name: 'Accounts Staff', email: 'accounts@school.test', role: 'ACCOUNTS', passwordHash: await hash('Accounts@12345') },
    { name: 'Mrs. Rao', email: 'teacher1@school.test', role: 'CLASS_TEACHER', passwordHash: await hash('Teacher@12345') },
    { name: 'Mr. Iyer', email: 'teacher2@school.test', role: 'CLASS_TEACHER', passwordHash: await hash('Teacher@12345') },
    { name: 'Ms. Dutta', email: 'teacher3@school.test', role: 'CLASS_TEACHER', passwordHash: await hash('Teacher@12345') },
    { name: 'Coach Singh', email: 'pt@school.test', role: 'PT_TEACHER', passwordHash: await hash('Coach@12345') },
  ]);
  const accountsUser = users[1];
  const teachers = users.slice(2, 5);
  const ptUser = users[5];

  // ---- settings, years, classes ----
  await Setting.create({ key: 'general', schoolName: 'Demo Public School' });
  const settings = (await Setting.findOne({ key: 'general' }).lean());
  const [prevYear, year] = await AcademicYear.insertMany([
    { name: '2025-26', startYear: 2025, isActive: false, isLocked: true },
    { name: '2026-27', startYear: 2026, isActive: true, isLocked: false },
  ]);
  const classes = await SchoolClass.insertMany(SECTIONS.map((s, i) => ({ name: `Class ${i + 1}`, order: i + 1, sections: s })));

  // ---- subjects, exams, fee structure ----
  const subjectNames = (order) => (order <= 2 ? ['English', 'Hindi', 'Mathematics', 'Environmental Studies'] : ['English', 'Hindi', 'Mathematics', 'Science', 'Social Studies', 'Computer']);
  const subjects = await Subject.insertMany(classes.flatMap((c) => subjectNames(c.order).map((name) => ({ name, schoolClass: c._id }))));
  const subjectsByClass = new Map();
  subjects.forEach((s) => subjectsByClass.set(String(s.schoolClass), [...(subjectsByClass.get(String(s.schoolClass)) || []), s]));

  const prevExams = await Exam.insertMany([{ name: 'Annual', type: 'ANNUAL', academicYear: prevYear._id, maxMarks: 100, order: 4 }]);
  const exams = await Exam.insertMany([
    { name: 'Unit Test 1', type: 'UNIT_TEST', academicYear: year._id, maxMarks: 25, order: 1 },
    { name: 'Half Yearly', type: 'HALF_YEARLY', academicYear: year._id, maxMarks: 100, order: 2 },
    { name: 'Unit Test 2', type: 'UNIT_TEST', academicYear: year._id, maxMarks: 25, order: 3 },
    { name: 'Annual', type: 'ANNUAL', academicYear: year._id, maxMarks: 100, order: 4 },
  ]);

  const structures = await FeeStructure.insertMany(
    classes.map((c) => ({
      academicYear: year._id,
      schoolClass: c._id,
      heads: [
        { name: 'Tuition Fee', amount: 1200 + c.order * 150, type: 'MONTHLY' },
        { name: 'Computer Fee', amount: 150, type: 'MONTHLY' },
        { name: 'Annual Charges', amount: 2500, type: 'ANNUAL' },
      ],
    }))
  );
  const structByClass = new Map(structures.map((s) => [String(s.schoolClass), s.toObject()]));

  // ---- class teachers (round robin over sections) ----
  const assignments = [];
  let t = 0;
  classes.forEach((c) => c.sections.forEach((section) => assignments.push({ academicYear: year._id, schoolClass: c._id, section, teacher: teachers[t++ % teachers.length]._id })));
  await ClassAssignment.insertMany(assignments);

  // ---- students, enrollments, ledgers, payments, marks ----
  let admSeq = 0;
  let rcptSeq = 0;
  const students = [], enrollments = [], ledgers = [], payments = [], marks = [], activities = [];
  const prevRoll = new Map();
  const today = new Date();

  for (const c of classes) {
    for (const section of c.sections) {
      const count = between(8, 11);
      for (let i = 1; i <= count; i++) {
        const female = rnd() < 0.5;
        const name = `${pick(female ? FIRST_F : FIRST_M)} ${pick(LAST)}`;
        const sid = oid();
        students.push({
          _id: sid,
          admissionNo: admissionNoFrom(2026, ++admSeq),
          fullName: name,
          dob: new Date(2026 - (5 + c.order), between(0, 11), between(1, 28)),
          gender: female ? 'FEMALE' : 'MALE',
          bloodGroup: pick(['A+', 'B+', 'O+', 'AB+', 'O-']),
          category: pick(['GENERAL', 'OBC', 'SC', 'ST']),
          father: { name: `${pick(FIRST_M)} ${name.split(' ')[1]}`, occupation: pick(['Teacher', 'Engineer', 'Shopkeeper', 'Doctor', 'Driver']) },
          mother: { name: `${pick(FIRST_F)} ${name.split(' ')[1]}`, occupation: pick(['Homemaker', 'Nurse', 'Teacher', 'Tailor']) },
          phone: `98${between(10000000, 99999999)}`,
          currentAddress: `${between(1, 99)}, Park Street, Kolkata`,
          admissionDate: new Date(2026, 3, 1),
          status: 'ACTIVE',
        });
        const enr = {
          _id: oid(), student: sid, academicYear: year._id, schoolClass: c._id, section, rollNo: i,
          usesTransport: rnd() < 0.4,
          discount: rnd() < 0.1 ? { type: 'PERCENT', value: 10, reason: 'Sibling discount' } : { type: 'NONE', value: 0 },
          resultStatus: 'PENDING',
        };
        enrollments.push(enr);

        // ledger + payments (most students paid April..Sep/Oct; some are defaulters)
        const docs = buildLedgerDocs({ enrollment: enr, year, structure: structByClass.get(String(c._id)), settings });
        const paidMonths = rnd() < 0.7 ? between(5, 8) : between(0, 4);
        const items = [];
        docs.forEach((l, idx) => {
          l._id = oid();
          l.principalPaid = 0; l.finePaid = 0; l.fineWaived = 0; l.fineFrozen = 0; l.carriedForward = false; l.carriedAmount = 0;
          if (idx < paidMonths) {
            l.principalPaid = l.netAmount;
            items.push({ ledger: l._id, monthLabel: l.monthLabel, principal: l.netAmount, fine: 0, due: l.dueDate });
          }
          ledgers.push(l);
        });
        // one receipt per student per 2 months
        for (let k = 0; k < items.length; k += 2) {
          const part = items.slice(k, k + 2);
          let when = new Date(part[part.length - 1].due.getTime() - between(1, 8) * 86400000);
          if (when > today) when = today;
          payments.push({
            receiptNo: receiptNoFrom(2026, ++rcptSeq), enrollment: enr._id, student: sid, academicYear: year._id,
            items: part.map(({ due, ...p }) => p),
            totalAmount: round2(part.reduce((s, p) => s + p.principal, 0)),
            mode: pick(['CASH', 'UPI', 'UPI', 'CASH', 'CHEQUE', 'BANK']), reference: undefined,
            paymentDate: when, receivedBy: accountsUser._id, receivedByName: accountsUser.name, status: 'ACTIVE',
          });
        }

        // marks: this year (Unit Test 1 + Half Yearly) and last year's Annual
        const ability = between(40, 96);
        const subs = subjectsByClass.get(String(c._id));
        for (const ex of exams.slice(0, 2)) {
          for (const s of subs) {
            const pct = Math.min(100, Math.max(18, ability + between(-12, 10)));
            marks.push({ academicYear: year._id, exam: ex._id, enrollment: enr._id, student: sid, schoolClass: c._id, section, subject: s._id, marksObtained: Math.round((pct / 100) * ex.maxMarks), maxMarks: ex.maxMarks });
          }
        }
        if (c.order > 1) {
          const pc = classes[c.order - 2];
          const roll = (prevRoll.get(String(pc._id)) || 0) + 1;
          prevRoll.set(String(pc._id), roll);
          const pe = { _id: oid(), student: sid, academicYear: prevYear._id, schoolClass: pc._id, section: pc.sections[0], rollNo: roll, resultStatus: 'PROMOTED' };
          enrollments.push(pe);
          for (const s of subjectsByClass.get(String(pc._id))) {
            const pct = Math.min(100, Math.max(25, ability - 3 + between(-10, 10)));
            marks.push({ academicYear: prevYear._id, exam: prevExams[0]._id, enrollment: pe._id, student: sid, schoolClass: pc._id, section: pc.sections[0], subject: s._id, marksObtained: pct, maxMarks: 100 });
          }
        }

        // activities
        if (rnd() < 0.3) {
          const cat = pick(['SPORTS', 'SPORTS', 'CULTURAL', 'COMPETITION', 'AWARD']);
          activities.push({
            student: sid, academicYear: year._id, category: cat,
            title: cat === 'SPORTS' ? pick(['Cricket', 'Football', 'Kabaddi', 'Athletics 100m', 'Kho-Kho']) : cat === 'CULTURAL' ? pick(['Dance', 'Singing', 'Drama']) : cat === 'COMPETITION' ? pick(['Maths Olympiad', 'Science Exhibition', 'Spelling Bee']) : 'Best Student Award',
            level: pick(['SCHOOL', 'SCHOOL', 'INTER_SCHOOL', 'DISTRICT', 'STATE']),
            result: pick(['Winner', 'Runner-up', 'Participation', 'Winner']),
            activityDate: new Date(2026, between(5, 10), between(1, 28)), venue: 'School Ground', inCharge: ptUser.name, createdBy: ptUser._id,
          });
        }
      }
    }
  }

  await Student.insertMany(students);
  await Enrollment.insertMany(enrollments);
  await FeeLedger.insertMany(ledgers);
  await Payment.insertMany(payments);
  await Mark.insertMany(marks);
  await Activity.insertMany(activities);
  await Counter.insertMany([{ _id: 'admission', seq: admSeq }, { _id: 'receipt-2026', seq: rcptSeq }]);

  console.log(`\nDemo data created: ${students.length} students, ${ledgers.length} fee months, ${payments.length} receipts, ${marks.length} marks.\n`);
  console.log('Logins:');
  console.log('  Dean            dean@school.test      Dean@12345');
  console.log('  Accounts        accounts@school.test  Accounts@12345');
  console.log('  Class teacher   teacher1@school.test  Teacher@12345  (also teacher2, teacher3)');
  console.log('  PT teacher      pt@school.test        Coach@12345\n');
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
