# School Management System: Backend (Part 1)

Node.js + Express + MongoDB (Mongoose). Complete English API. JWT login. Roles: DEAN, ACCOUNTS, CLASS_TEACHER, PT_TEACHER.

## Run
```
cd server
npm install
copy .env.example .env      (Mac/Linux: cp .env.example .env)   then edit .env
npm run seed                # fake demo data
npm run dev                 # http://localhost:5000/api/health
```

## Demo logins (after seed)
| Role | Email | Password |
|---|---|---|
| Dean | dean@school.test | Dean@12345 |
| Accounts | accounts@school.test | Accounts@12345 |
| Class teacher | teacher1@school.test | Teacher@12345 |
| PT teacher | pt@school.test | Coach@12345 |

## API (all under /api, send `Authorization: Bearer <token>`)
- POST /auth/login, GET /auth/me, POST /auth/change-password
- /users (Dean): list, create, PATCH /:id, POST /:id/reset-password
- /settings: general, years, classes, assignments, fee-structures, subjects, exams (read: all, write: Dean)
- /students: GET list, POST (Dean), GET /:id/profile, PUT /:id (Dean), PATCH /enrollments/:id (Dean)
- /fees (Accounts, Dean): summary, defaulters, student/:enrollmentId, payments (list/create/cancel), ledgers/:id/waive-fine (Dean), enrollments/:id/discount
- /academics (Dean, Class teacher): marks (GET sheet, POST save), results, top, top/school, report-card/:enrollmentId, enrollments/:id/remark
- /activities (PT, Dean): CRUD + student-search
- /dashboard/dean, /dashboard/accounts
- /promotion/preview, POST /promotion (Dean)
- /audit (Dean)

## Rules built in
- Late fine = fixed amount + per-day amount (editable in Settings: fixed, per day, grace days, max cap).
- Receipts are never deleted, only cancelled with a reason.
- Fee changes in Settings never change old ledgers.
- Locked academic year cannot be edited.
- Audit log: all fee actions + every marks change + promotion.
- Class teacher can only access their own class + section (checked on the server).
