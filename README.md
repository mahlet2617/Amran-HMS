# AMRAN Hospital - Clinic Management System Backend

A secure, role-based backend and clinic management portal built with **Node.js** and **Express 5**, using **XAMPP's MySQL / MariaDB** for persistent data storage.

---

## 1. Project Overview & Architecture

The system provides a complete clinic management workflow with strict role-based access control (RBAC), data privacy, anti-double-booking appointment scheduling, and full audit logging.

### Four System Roles

1. **Admin**:
   - Manage staff accounts (`admin`, `receptionist`, `doctor`), change staff roles, and activate/deactivate accounts.
   - Configure clinic settings, departments, medical services, and doctor working schedules.
   - Access system-wide records and complete audit logs.
   - Protected by safety rules: cannot change own role, cannot deactivate own account, and cannot demote the last active administrator.
2. **Receptionist**:
   - Register new patients with temporary credentials.
   - View patient lists with **basic reception details only** (sensitive fields like date of birth, home address, and emergency contacts are automatically stripped).
   - Create confirmed appointments, handle patient check-ins, cancel, or reschedule bookings.
   - **Strict Privacy**: Receptionists are completely forbidden from viewing or altering clinical notes, diagnoses, and prescriptions.
3. **Doctor**:
   - View their working schedules and assigned patients.
   - Manage consultations, clinical visits, diagnoses, medical notes, and prescriptions.
   - Confirm, check in, complete, or cancel their assigned appointments.
   - **Strict Privacy**: Doctors can only view records for patients assigned to them; unauthorized access to other doctors' patients is blocked.
4. **Patient**:
   - Register self-service accounts and update permitted demographic information (phone, address, emergency contact).
   - Request appointments (commencing in `requested` status), reschedule, or cancel them according to clinic rules.
   - View only their own appointment history and personal clinical records (diagnoses and prescriptions).
   - **Strict Privacy**: Patients cannot see any other patient's information or appointments.

---

## 2. Project Directory Structure

```
Task2/
├── package.json             # NPM package manifest (Express 5, mysql2, nodemailer)
├── server.js                # Server entry point with MySQL connection & static frontend hosting
├── schema.sql               # Complete SQL schema for XAMPP MySQL / MariaDB
├── migrations/
│   └── 001-init-mysql.sql   # Database migration DDL
├── src/
│   ├── app.js               # Express application with routes, RBAC middlewares, and audit logging
│   ├── config.js            # Configuration loader and environment variable manager
│   ├── database.js          # MySQL connection pool, transaction helper, and migration runner
│   ├── mailer.js            # Password reset email transport
│   └── security.js          # Scrypt password hashing, session tokens, and input validators
├── scripts/
│   ├── setup-db.js          # Database creation, table migration, and seeding script
│   └── create-admin.js      # Secure interactive CLI to bootstrap the initial admin account
├── test/
│   └── api.test.js          # Automated tests for login, RBAC, privacy, and appointment conflicts
├── .env.example             # Example environment file with XAMPP database defaults
├── .env                     # Local environment settings
├── API.md                   # Detailed REST API endpoint documentation with JSON payloads
├── README.md                # This setup and operational guide
└── (Frontend HTML/CSS/JS)   # welcome.html, login.html, appointment.html, signup.html, etc.
```

---

## 3. Prerequisites & XAMPP Setup

### Step 1: Start XAMPP MySQL
1. Open the **XAMPP Control Panel**.
2. Start the **Apache** module (optional, if you wish to use phpMyAdmin).
3. Start the **MySQL** module.
4. Verify MySQL is running on port `3306` (the default).

### Step 2: Database Initialization

You have two easy ways to set up the database:

#### Option A: Automated CLI Command (Recommended)
From the project folder, run:
```powershell
node scripts/setup-db.js
```
*(Or `npm run setup-db`)*

This script automatically:
- Connects to your XAMPP MySQL server.
- Creates the `amran_hospital` database with `utf8mb4` encoding.
- Migrates all 13 required relational tables, foreign key constraints, and indexes.
- Seeds default hospital departments (General Medicine, Cardiology, Pediatrics, Orthopedics) and services.

#### Option B: phpMyAdmin Import
1. In your browser, open [http://localhost/phpmyadmin](http://localhost/phpmyadmin).
2. Click the **Import** tab.
3. Choose the [schema.sql](file:///c:/Users/User/OneDrive/Desktop/Task2/schema.sql) file located in the project root.
4. Click **Go** at the bottom to execute the script.

---

## 4. Environment Configuration

Copy `.env.example` to `.env` if not already created:
```powershell
Copy-Item .env.example .env
```

Default settings match standard XAMPP installations:
```ini
NODE_ENV=development
PORT=3000
APP_ORIGIN=http://localhost:3000

# XAMPP MySQL Settings
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=amran_hospital

# Session security
SESSION_COOKIE_NAME=clinic_session
SESSION_TTL_HOURS=8
RESET_TOKEN_TTL_MINUTES=30
```

---

## 5. Create the Initial Admin Account

To securely bootstrap the first administrator without exposing passwords in files or logs, run:

```powershell
node scripts/create-admin.js
```
*(Or `npm run create-admin`)*

- You will be interactively prompted for the **Admin email**, **Full name**, and **Password** (password input is masked in the terminal).
- The password will be hashed using `scrypt` with a cryptographically random salt.
- An audit entry (`admin.bootstrap_created`) will be recorded.
- **Bootstrap Safety Lock**: Once an admin account exists, subsequent calls to this script will be automatically rejected.

---

## 6. Running the Backend & Web Portal

### Start the Server:
```powershell
node server.js
```
*(Or `npm start`, or `npm run dev` for auto-reloading)*

Open your browser at:
- **Clinic Portal**: [http://localhost:3000](http://localhost:3000)
- **Login / Register**: [http://localhost:3000/login.html](http://localhost:3000/login.html)
- **Book Appointment**: [http://localhost:3000/appointment.html](http://localhost:3000/appointment.html)

---

## 7. Running the Automated Tests

The automated test suite verifies:
- Password hashing with scrypt and salt; rejection of client-chosen roles during public registration.
- Role-based middleware enforcement (admin route protections, patient privilege boundaries).
- Patient data privacy (receptionists blocked from clinical records; address/DOB stripped from reception lists).
- Account deactivation (immediate session termination).
- Patient privacy isolation (patients see only their own appointments and records).
- Anti-double-booking protection (overlapping appointments rejected with `409 APPOINTMENT_CONFLICT`; out-of-schedule requests rejected with `409 OUTSIDE_AVAILABILITY`).
- Password reset workflows (single-use tokens, session revocation).
- Doctor privacy (doctors cannot access unassigned patient records).

To run the test suite:
```powershell
node --test
```
*(Or `npm test`)*
