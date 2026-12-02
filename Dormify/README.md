# Dormify — Modern Luxury Hostel Management System (MERN)

Dormify is an all-in-one, enterprise-grade, role-based Hostel Management Platform built with the **MERN** stack (MongoDB, Express.js, React 18, Node.js, and Vite). It streamlines hostel administration, room & bed allocations, dues tracking, digital payment receipts, maintenance ticketing, gate security visitor logs, meal menus, and hostel announcements.

---

## 🛠️ Technology Stack & Architecture

- **Backend:** Node.js (ESM), Express.js, Mongoose ODM, Zod schema validation, Helmet security headers, Express-Rate-Limit, Express-Mongo-Sanitize, BCrypt.js password hashing, JSON Web Tokens (JWT), Node-Cron for automated overdue processing.
- **Frontend:** React 18, Vite, React Router v6, Lucide React icons, Tailwind CSS / custom luxury styling tokens with zero external UI kits.
- **Testing:** Jest 29, Supertest 7, MongoMemoryServer 11 (fully in-memory isolated database runs).

---

## ⚙️ Environment Variables & Configuration

The backend requires the following environment variables defined in `server/.env` (see `server/.env.example` for reference):

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `PORT` | HTTP port the Express server listens on | `5001` |
| `MONGODB_URI` | MongoDB connection string (Local or MongoDB Atlas) | `mongodb+srv://<user>:<password>@cluster0.mongodb.net/dormify` |
| `JWT_SECRET` | Cryptographically secure secret string for signing JWT tokens | `dormify_jwt_secret_2026_hostel_mgmt` |
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) | `development` |
| `CLIENT_URL` | Allowed origin for Cross-Origin Resource Sharing (CORS) | `http://localhost:3000` |

> **Note:** The server exits immediately on startup with a clear error if either `MONGODB_URI` or `JWT_SECRET` is missing.

---

## 🚀 Setup & Running Locally

### 1. Install Dependencies
```bash
# In the project root, install root, server, and client packages:
npm run install-all
```

### 2. Seed Default Database Records
```bash
# In project root:
npm run seed

# Or directly inside the server folder:
npm --prefix server run seed
```
> **Production Safety:** The seed script safely inspects `NODE_ENV` and refuses to run against a production database unless invoked explicitly with `--force`. It prints the target database host before clearing collections.

### 3. Start Development Servers
```bash
# Starts Express API (port 5001) and Vite React client (port 3000) concurrently:
npm run dev
```
- **Web App (Vite React Client):** [http://localhost:3000](http://localhost:3000)
- **API Server (Express):** [http://localhost:5001](http://localhost:5001)
- **Health Check Endpoint:** [http://localhost:5001/api/health](http://localhost:5001/api/health)

---

## 🔑 Default Seeded Login Credentials

| Role | Name | Email | Password | Scope & Key Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | Hostel Director | `admin@dormify.com` | `Admin@123` | Full administrative control: manage users, rooms, bed allocations, record payments, manage receipts & audit trail, complaints, gate visitors, notices, mess menus. |
| **Staff** | Rajesh Kumar | `staff.rajesh@dormify.com` | `Staff@123` | Duty desk: assigned maintenance tasks (status updates with remarks), visitor gate entry/exit logging, read-only room availability, basic resident directory (name, room, phone), notices & food menu. |
| **Staff (Mess Duty)** | Priya Sharma | `staff.priya@dormify.com` | `Staff@123` | Duty desk + meal management permissions: can schedule and update daily dining menus. |
| **Resident** | Aarav Patel | `aarav.patel@example.com` | `Resident@123` | Resident portal: allocated room & bed details, rent dues & payment receipts, maintenance requests (can cancel pending), pre-register expected visitors, view notices, view dining menu & mess subscriptions. |
| **Resident 2** | Sneha Reddy | `sneha.reddy@example.com` | `Resident@123` | Active resident in Room 201, Bed A. |
| **Resident 3** | Vikram Singh | `vikram.singh@example.com` | `Resident@123` | Active resident in Room 301, Bed A. |
| **Resident 4** | Ananya Deshmukh | `ananya.deshmukh@example.com` | `Resident@123` | Active resident in Room 201, Bed B. |

---

## 🧪 Running the Automated Test Suite

Dormify includes a comprehensive backend automated test suite written with **Jest**, **Supertest**, and **MongoMemoryServer** running directly in-memory (no external MongoDB instance required).

```bash
# Run all backend test specifications:
npm --prefix server test
```

### Test Specifications Covered (64 Automated Tests):
1. **`tests/role_matrix.test.js` (36 tests):**
   - Unauthenticated requests (no token) -> exact `401 Unauthorized` across all endpoints.
   - Deactivated users (`isActive: false`) -> exact `401 Unauthorized`.
   - Pending unallocated residents -> exact `403 Forbidden` (`isPending: true`) on payments, complaints, visitors, and rooms.
   - Staff role boundary enforcements -> exact `403 Forbidden` on payments, room creation, resident creation, admin dashboard, notices, and mess menus (unless `messDuty: true`).
   - Resident role boundary enforcements -> exact `403 Forbidden` on user management, rooms, notices, and admin dashboard.
   - Admin access -> exact `200/201` across all management routes.
2. **`tests/room_rules.test.js` (10 tests):**
   - Double-bed allocation block (`400 Bad Request`).
   - Maintenance room allocation block (`400 Bad Request`).
   - Move resident flow (recomputes occupancy and bed statuses in both old and new rooms).
   - Unassign resident (resets resident status to `pending`, clears room/bed, and frees the bed).
   - Check-out resident with unpaid dues confirmation check (`requiresConfirmation: true` unless `confirmUnpaidDues: true`).
   - Rejection of second checkout attempt on already checked-out resident.
   - Room capacity safety constraint (cannot reduce room capacity below active occupancy).
3. **`tests/payment_rules.test.js` (7 tests):**
   - Receipt immutability: Paid payment records cannot be deleted (`400 Bad Request`).
   - Un-receipted pending payments can be deleted.
   - Payment corrections audit trail: Appending adjustment with remark to payment receipt.
   - Unique billing month rent constraint: Cannot create duplicate rent payments for same resident and month (`400 Bad Request`).
   - Payment ownership: Resident cannot view another resident's payment detail (`403 Forbidden`).
   - Automated overdue cron job logic: Past-due pending payments transition to `overdue`.
4. **`tests/complaint_visitor_rules.test.js` (11 tests):**
   - Resident creates complaint with valid category and priority enums.
   - Resident ownership: Resident B cannot view Resident A's complaint (`403 Forbidden`).
   - Staff unassigned complaint block: Staff cannot view or update complaints not assigned to them (`403 Forbidden`).
   - Staff status machine: Allowed transitions `pending -> inProgress -> resolved` with mandatory remarks.
   - Staff cannot cancel complaints (`403 Forbidden`).
   - Resident can cancel their own complaint only while `pending` (`400 Bad Request` if `inProgress` or `resolved`).
   - Visitor pre-registration: Resident ID is inferred from the authenticated token, not client request body.
   - Resident B cannot view Resident A's visitors (`403 Forbidden`).
   - Staff check-in and check-out: Rejects duplicate check-out of an already checked-out visitor (`400 Bad Request`).
   - Roommate privacy: Resident querying room details sees only `occupied`/`available` bed status with roommate contact details masked; Admin sees full details.

---

## 🧭 Navigation & Role Access Matrix

| Module / Action | Admin | Staff | Resident |
| :--- | :---: | :---: | :---: |
| **Public Landing Page** | `/` (Auto-redirects to `/admin/dashboard`) | `/` (Auto-redirects to `/staff/dashboard`) | `/` (Auto-redirects to `/resident/dashboard`) |
| **Role Dashboard** | `/admin/dashboard` (Full Hostel Metrics) | `/staff/dashboard` (Assigned Tasks & Gate) | `/resident/dashboard` (Room, Bed & Dues) |
| **Manage Users & Roles** | ✅ Full control | ❌ Forbidden (`403`) | ❌ Forbidden (`403`) |
| **Approve Pending Residents** | ✅ Requires assigning room & bed | ❌ Forbidden (`403`) | ❌ Forbidden (`403`) |
| **Rooms & Beds Management** | ✅ Create / Edit / Delete / Move / Unassign | 👁️ Read-only availability | 👁️ Own room only (roommates masked) |
| **Bed Double Allocation** | ❌ Blocked by partial unique index | ❌ Forbidden (`403`) | ❌ Forbidden (`403`) |
| **Resident Directory** | ✅ Full records, ID & Guardian info | 👁️ Basic info only (Name, Room, Phone) | ❌ Forbidden (`403`) |
| **Resident Check-out** | ✅ Confirms unpaid dues; frees bed | ❌ Forbidden (`403`) | ❌ Forbidden (`403`) |
| **Rent & Fee Payments** | ✅ Create rent, record payment & view all | ❌ Forbidden (`403`) | 👁️ View own dues & receipts only |
| **Receipt Immutability** | ✅ Cannot delete paid receipts; audit corrections only | ❌ Forbidden (`403`) | ❌ Read-only |
| **Complaints / Maintenance** | ✅ Assign staff, update status, view all | ✅ Update assigned tasks with remarks | ✅ Submit & track own (cancel if pending) |
| **Visitor Gate Management** | ✅ View all & edit entries | ✅ Log gate check-in & check-out | ✅ Pre-register expected guests |
| **Notice Board** | ✅ Create / Edit / Delete / Publish | 👁️ View notices | 👁️ View notices |
| **Food & Dining Menu** | ✅ Create & schedule daily menus | 🔄 Edit daily menu if `messDuty: true` | 👁️ View menu & dining feedback |
| **Profile & Password** | ✅ Update own profile | ✅ Update own profile | ✅ Update own profile (forced on temp pwd) |
| **Forgot / Reset Password** | ✅ Self-service token reset | ✅ Self-service token reset | ✅ Self-service token reset |

---

## 📡 REST API Security & Endpoint Matrix

### Authentication & Users
- `POST /api/auth/register` — Public (Forces `role: 'resident'`)
- `POST /api/auth/login` — Public (Rate limited; returns JWT)
- `POST /api/auth/forgot-password` — Public (Issues 1-hour crypto reset token)
- `POST /api/auth/reset-password/:token` — Public (Updates password with token)
- `GET /api/auth/me` — Protected (All authenticated roles)
- `PUT /api/auth/profile` — Protected (All authenticated roles)
- `PUT /api/auth/change-password` — Protected (All authenticated roles)
- `GET /api/auth/users` — Protected (`admin` only)
- `POST /api/auth/users` — Protected (`admin` only: create staff or resident)
- `PUT /api/auth/users/:id` — Protected (`admin` only)
- `DELETE /api/auth/users/:id` — Protected (`admin` only: cannot delete self or last admin)
- `PUT /api/auth/residents/:id/approve` — Protected (`admin` only: requires room & bed)

### Dashboards
- `GET /api/dashboard/admin` — Protected (`admin` only)
- `GET /api/dashboard/staff` — Protected (`staff` only)
- `GET /api/dashboard/resident` — Protected (`resident` only)
- `GET /api/dashboard/audit-logs` — Protected (`admin` only)
- `GET /api/dashboard/reports/:type/csv` — Protected (`admin` only)

### Rooms & Allocations
- `GET /api/rooms` — Protected (All authenticated roles)
- `GET /api/rooms/:id` — Protected (Roommates masked for non-admins)
- `POST /api/rooms` — Protected (`admin` only)
- `PUT /api/rooms/:id` — Protected (`admin` only: capacity cannot drop below occupancy)
- `DELETE /api/rooms/:id` — Protected (`admin` only: cannot delete occupied room)
- `POST /api/rooms/:id/assign` — Protected (`admin` only: blocks occupied & maintenance beds)
- `POST /api/rooms/:id/unassign` — Protected (`admin` only: resets resident to pending)
- `POST /api/rooms/move` — Protected (`admin` only: moves resident between rooms/beds)

### Residents
- `GET /api/residents` — Protected (`admin` gets full record, `staff` gets sanitized name/room/phone, `resident` gets 403)
- `GET /api/residents/:id` — Protected (`admin`, `staff` basic details, `resident` own profile only)
- `POST /api/residents` — Protected (`admin` only)
- `PUT /api/residents/:id` — Protected (`admin` only)
- `PUT /api/residents/:id/checkout` — Protected (`admin` only: requires confirmation if dues exist)
- `PUT /api/residents/:id/checkin` — Protected (`admin` only)
- `GET /api/residents/my-profile` — Protected (`resident` only)

### Rent & Payments
- `GET /api/payments` — Protected (`admin` views all, `resident` views own, `staff` gets 403)
- `GET /api/payments/my` — Protected (`resident` only)
- `GET /api/payments/dues-report` — Protected (`admin` only)
- `GET /api/payments/:id` — Protected (`admin` and owning `resident`; `staff` gets 403)
- `POST /api/payments` — Protected (`admin` only: enforces unique month for rent)
- `POST /api/payments/:id/record` — Protected (`admin` only: saves as finalized receipt)
- `PUT /api/payments/:id/status` — Protected (`admin` only: audit remark required for receipts)
- `POST /api/payments/:id/correction` — Protected (`admin` only: append audit trail)
- `DELETE /api/payments/:id` — Protected (`admin` only: blocks deleting saved receipts)

### Complaints & Maintenance
- `GET /api/complaints` — Protected (`admin` views all, `staff` assigned only, `resident` own only)
- `GET /api/complaints/my` — Protected (`resident` only)
- `POST /api/complaints` — Protected (`resident`, `admin`)
- `GET /api/complaints/:id` — Protected (Enforces ownership & assignment)
- `PUT /api/complaints/:id` — Protected (`admin` full edit, `staff` status update with remarks, `resident` cancel pending only)
- `PUT /api/complaints/:id/assign` — Protected (`admin` only)

### Visitors
- `GET /api/visitors` — Protected (`admin` and `staff` view logs; `resident` views own guests)
- `GET /api/visitors/today` — Protected (`admin`, `staff`)
- `GET /api/visitors/my` — Protected (`resident` only)
- `POST /api/visitors` — Protected (`admin`, `staff`, `resident`: auto-binds resident)
- `PUT /api/visitors/:id/checkin` — Protected (`admin`, `staff`)
- `PUT /api/visitors/:id/checkout` — Protected (`admin`, `staff`: blocks duplicate checkout)
- `PUT /api/visitors/:id` — Protected (`admin` only)

### Notices
- `GET /api/notices` — Protected (All authenticated roles)
- `GET /api/notices/:id` — Protected (All authenticated roles)
- `POST /api/notices` — Protected (`admin` only)
- `PUT /api/notices/:id` — Protected (`admin` only)
- `DELETE /api/notices/:id` — Protected (`admin` only)

### Food & Mess
- `GET /api/mess/menu` — Protected (All authenticated roles)
- `GET /api/mess/menu/today` — Protected (All authenticated roles)
- `POST /api/mess/menu` — Protected (`admin` only: enforces unique date)
- `PUT /api/mess/menu/:id` — Protected (`admin`, and `staff` with `messDuty: true`)
- `GET /api/mess/subscriptions` — Protected (`admin` views all, `resident` views own)
- `POST /api/mess/subscriptions` — Protected (`resident`, `admin`)
- `DELETE /api/mess/subscriptions/:id` — Protected (`resident`, `admin`)
- `POST /api/mess/feedback` — Protected (`resident` only)
- `GET /api/mess/feedback` — Protected (`admin` only)
