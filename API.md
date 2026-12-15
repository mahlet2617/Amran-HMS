# AMRAN Hospital Clinic Management System - API Documentation

Base path: `/api/v1`  
Protocol: `HTTP/1.1` or `HTTP/2` with JSON payloads (`application/json`) and secure same-origin HttpOnly cookie sessions.  
Database: **MySQL / MariaDB (XAMPP)** on `localhost:3306`.

---

## 1. Authentication & Security Model

- **Session Handling**: Authentication is stateful using high-entropy 32-byte cryptographic session tokens (`base64url`). The client receives an `HttpOnly`, `SameSite=Strict` session cookie (`clinic_session`). The server stores only the SHA-256 hash of the token in the `sessions` table.
- **Passwords**: Passwords are validated (12–128 characters) and hashed with Node.js `crypto.scrypt` using a 16-byte cryptographically random salt ($N=16384, r=8, p=1$, derived length 64 bytes).
- **Audit Logging**: Sensitive operations (logins, logouts, role alterations, deactivations, clinical notes, patient record accesses) are recorded in `audit_events`. **Passwords, hashes, and session tokens are never logged**.

---

## 2. Role-Based Access Control (RBAC) Matrix

| Endpoint Area | Admin | Receptionist | Doctor | Patient |
|---|---|---|---|---|
| **Staff & User Accounts** | Full management (list, create, role change, activation toggle) | None | None | None |
| **Clinic Settings** | Read / Update | None | None | None |
| **Departments & Services** | Full management (Create, Update, List all) | List active only | List active only | List active only |
| **Doctor Working Schedules** | Create, Update, Delete, List | View availability | View availability | View availability |
| **Audit Logs** | Paginated review | None | None | None |
| **Patient Demographics** | Full access (all fields) | Create patient, update demographics, list (basic info only: DOB/address stripped) | Assigned patients only | Own profile only (`/patients/me`) |
| **Appointments** | System-wide view | Create confirmed bookings, check-in, cancel, reschedule | View own schedule, check-in, complete, cancel | Request appointments, cancel own, reschedule own |
| **Visits & Medical Records** | None (clinical data isolation) | **Strictly Forbidden** (403) | Manage visits, clinical notes, diagnoses, and prescriptions for assigned patients | View own visits, notes, prescriptions (`/patients/me/records`) |

---

## 3. Response Format & Status Codes

### Success Response
```json
{
  "data": { ... },
  "pagination": { "limit": 25, "offset": 0, "total": 1 } // When applicable
}
```

### Error Response
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable description of error.",
    "details": { ... } // Optional
  }
}
```

| HTTP Status | Error Code | Description |
|---|---|---|
| **200 OK** | — | Request succeeded. |
| **201 Created** | — | Resource created successfully. |
| **204 No Content** | — | Action succeeded with no body (e.g. Logout, Password Reset Confirm). |
| **400 Bad Request** | `VALIDATION_ERROR` / `INVALID_PASSWORD` | Missing or invalid parameters in body or query string. |
| **401 Unauthorized** | `AUTHENTICATION_REQUIRED` / `INVALID_CREDENTIALS` | Invalid login credentials or missing/expired session cookie. |
| **403 Forbidden** | `FORBIDDEN` / `ACCOUNT_INACTIVE` / `SELF_ROLE_CHANGE` | Insufficient permissions for user role or disabled account. |
| **404 Not Found** | `NOT_FOUND` / `PATIENT_NOT_FOUND` | Requested entity does not exist or unassigned. |
| **409 Conflict** | `APPOINTMENT_CONFLICT` / `OUTSIDE_AVAILABILITY` / `EMAIL_IN_USE` | Double-booking or business rule conflict. |
| **429 Too Many Requests** | `RATE_LIMITED` | Authentication endpoint request quota exceeded. |

---

## 4. Authentication Endpoints

### 4.1 Patient Self-Registration
`POST /api/v1/auth/register` (Public)

Creates a new patient account. Public registration cannot select administrative roles or active status.

**Request:**
```json
{
  "email": "patient@example.com",
  "fullName": "Abebe Kebede",
  "password": "CorrectHorseBatteryPass123",
  "phone": "+251911223344",
  "dateOfBirth": "1992-05-14",
  "address": "Bole Subcity, Addis Ababa",
  "emergencyContact": "Almaz Kebede (+251922334455)"
}
```

**Response (201 Created):**
```json
{
  "data": {
    "id": "e2f18376-7881-4f1b-b461-8cfdbad1e295",
    "email": "patient@example.com",
    "fullName": "Abebe Kebede",
    "role": "patient"
  }
}
```

---

### 4.2 Sign In
`POST /api/v1/auth/login` (Public)

Authenticates user and returns an HttpOnly session cookie (`clinic_session`).

**Request:**
```json
{
  "email": "admin@amranhospital.com",
  "password": "SuperSecretAdminPass123"
}
```

**Response (200 OK):**
```json
{
  "data": {
    "user": {
      "id": "d0e12345-6789-4abc-def0-123456789abc",
      "email": "admin@amranhospital.com",
      "fullName": "Hospital Administrator",
      "role": "admin",
      "active": true,
      "createdAt": "2026-11-14T13:45:00.000Z"
    }
  }
}
```

---

### 4.3 Sign Out
`POST /api/v1/auth/logout` (Authenticated)

Revokes the active session from MySQL and clears the cookie. Returns `204 No Content`.

---

### 4.4 Get Current User Profile
`GET /api/v1/auth/me` (Authenticated)

Returns safe profile details of the signed-in user (no passwords or hashes).

---

### 4.5 Change Password
`POST /api/v1/auth/password` (Authenticated)

Changes password and revokes all active sessions for the user.

**Request:**
```json
{
  "currentPassword": "SuperSecretAdminPass123",
  "newPassword": "BrandNewSecretPassword456"
}
```

---

## 5. Administration Endpoints (Admin Role)

### 5.1 List Users
`GET /api/v1/admin/users?role=doctor&limit=25&offset=0`

Returns paginated users. Query parameter `role` can filter by `admin`, `receptionist`, `doctor`, or `patient`.

---

### 5.2 Create Staff Account
`POST /api/v1/admin/staff`

Creates a staff user account (`admin`, `receptionist`, or `doctor`).

**Request:**
```json
{
  "role": "doctor",
  "email": "dr.smith@amranhospital.com",
  "fullName": "Dr. Sarah Smith, MD",
  "password": "SecureDoctorPassword123"
}
```

**Response (201 Created):**
```json
{
  "data": {
    "id": "8c412f80-2a54-47b1-9122-c28643126f53",
    "email": "dr.smith@amranhospital.com",
    "fullName": "Dr. Sarah Smith, MD",
    "role": "doctor",
    "active": true
  }
}
```

---

### 5.3 Change User Role
`PATCH /api/v1/admin/users/:id/role`

Allows changing staff roles. Cannot change own role, demote the last admin, or cross the patient-staff boundary.

**Request:**
```json
{
  "role": "receptionist"
}
```

---

### 5.4 Account Activation Toggle
`PATCH /api/v1/admin/users/:id/activation`

Enables or disables an account. Deactivating a user terminates all of their active sessions immediately.

**Request:**
```json
{
  "active": false
}
```

---

### 5.5 Audit Logs
`GET /api/v1/admin/audit-events?limit=50&offset=0`

Retrieves system activity logs with actor IDs, event types, target IDs, and metadata.

---

### 5.6 Clinic Settings
- `GET /api/v1/admin/settings` - Retrieve all settings key-values.
- `PUT /api/v1/admin/settings/:key` - Update a specific clinic setting:
  ```json
  { "value": "AMRAN Hospital & Trauma Center" }
  ```

---

### 5.7 Departments & Services
- `GET /api/v1/admin/departments` - List all departments (including inactive).
- `POST /api/v1/admin/departments` - Create department:
  ```json
  { "name": "Neurology", "description": "Brain and nervous system specialists." }
  ```
- `PATCH /api/v1/admin/departments/:id` - Update name, description, or active status.
- `GET /api/v1/admin/services` - List all services.
- `POST /api/v1/admin/services` - Create service:
  ```json
  {
    "departmentId": "dept-uuid",
    "name": "Neurological Assessment",
    "durationMinutes": 45,
    "description": "Comprehensive nerve reflex and cognitive testing."
  }
  ```

---

### 5.8 Doctor Schedules
- `GET /api/v1/admin/schedules` - List all doctor working schedules.
- `POST /api/v1/admin/schedules` - Add working schedule:
  ```json
  {
    "doctorId": "doctor-user-uuid",
    "weekday": 1,
    "startTime": "09:00",
    "endTime": "17:00",
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31"
  }
  ```
- `DELETE /api/v1/admin/schedules/:id` - Remove schedule.

---

## 6. Receptionist & Patient Endpoints

### 6.1 Register Patient by Receptionist
`POST /api/v1/reception/patients` (Receptionist)

Registers a new patient with temporary credentials.

**Request:**
```json
{
  "email": "patient2@example.com",
  "fullName": "Chaltu Dibaba",
  "password": "TemporaryPassword123",
  "phone": "+251933445566",
  "dateOfBirth": "1988-11-20",
  "address": "Kirkos Subcity, Addis Ababa",
  "emergencyContact": "Dibaba Tola (+251944556677)"
}
```

---

### 6.2 Patient Demographic Privacy
- `GET /api/v1/admin/patients?search=abebe`
  - When accessed by **Admin**: Returns full patient details (including DOB, address, emergency contact).
  - When accessed by **Receptionist**: Returns **only basic details** needed for reception (`id`, `userId`, `fullName`, `email`, `phone`). DOB, address, and emergency contact are stripped.

---

### 6.3 Update Patient Demographics
- `PATCH /api/v1/reception/patients/:id` (Receptionist) - Updates demographic and contact fields.
- `PATCH /api/v1/patients/me` (Patient) - Patients update their own phone, address, or emergency contact.

---

## 7. Appointment Booking & Anti-Conflict Management

### 7.1 Check Doctor Availability
`GET /api/v1/doctors/:doctorId/availability?date=2030-01-07`

Returns the doctor's scheduled working hours for that date.

---

### 7.2 Book Appointment
`POST /api/v1/appointments` (Patient or Receptionist)

- When called by **Patient**: Starts in `requested` status. Patient ID is locked to the authenticated user.
- When called by **Receptionist**: Starts in `confirmed` status for any patient ID.

**Request:**
```json
{
  "doctorId": "8c412f80-2a54-47b1-9122-c28643126f53",
  "serviceId": "service-uuid",
  "startsAt": "2030-01-07T10:00:00.000Z",
  "reason": "Chest pain and shortness of breath."
}
```

**Anti-Double-Booking Protection:**
1. Verifies that the requested time falls within the doctor's working schedule.
2. Runs an atomic transaction query checking for active appointments (`requested`, `confirmed`, `checked_in`) overlapping the slot.
3. If doctor or patient already has an overlapping appointment, returns `409 Conflict`:
   ```json
   {
     "error": {
       "code": "APPOINTMENT_CONFLICT",
       "message": "The patient or doctor already has an appointment at that time."
     }
   }
   ```

---

### 7.3 Appointment Status & Rescheduling
`PATCH /api/v1/appointments/:id`

- **Status transitions**:
  - `requested` ➔ `confirmed` (Receptionist / Doctor) or `cancelled` (Patient / Receptionist / Doctor)
  - `confirmed` ➔ `checked_in` (Receptionist / Doctor) or `cancelled`
  - `checked_in` ➔ `completed` (Doctor only) or `cancelled`
- **Permissions**:
  - **Receptionists cannot mark visits completed**.
  - **Patients cannot check in appointments**.
  - **Future appointments cannot be completed**.

---

## 8. Clinical Visits & Records (Doctor & Patient Isolation)

### 8.1 Create Visit
`POST /api/v1/appointments/:id/visits` (Doctor only)

Doctor creates a clinical visit after an appointment has been checked in or completed.

```json
{
  "summary": "Patient presented with episodic palpitations during exertion."
}
```

---

### 8.2 Add Clinical Note & Diagnosis
`POST /api/v1/visits/:visitId/notes` (Doctor only)

```json
{
  "diagnosis": "Sinus Tachycardia, mild stress-induced",
  "body": "BP 125/80, HR 98 bpm. Regular rhythm. Prescribed lifestyle modification and low-dose beta blocker."
}
```

---

### 8.3 Add Prescription
`POST /api/v1/visits/:visitId/prescriptions` (Doctor only)

```json
{
  "medication": "Metoprolol Tartrate 25mg",
  "instructions": "Take 1 tablet orally once daily in the morning with food."
}
```

---

### 8.4 Doctor Assigned Patient Records Lookup
`GET /api/v1/doctor/patients/:patientId/records` (Doctor only)

Doctors can only view medical histories and clinical notes for patients who have appointments assigned to that doctor. If not assigned, returns `404 Not Found`.

---

### 8.5 Patient Personal Medical Records
`GET /api/v1/patients/me/records` (Patient only)

Returns only the authenticated patient's clinical visits, notes, diagnoses, and prescriptions. Patients cannot view any other patient's clinical notes.
