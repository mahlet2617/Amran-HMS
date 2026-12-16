const test = require("node:test");
const assert = require("node:assert/strict");
const mysql = require("mysql2/promise");
const { createDatabase } = require("../src/database");
const { createApp } = require("../src/app");
const { hashPassword, randomUUID } = require("../src/security");

const PASSWORD = "correct horse battery staple";
const sharedPasswordHashPromise = hashPassword(PASSWORD);

const TEST_DB_CONFIG = {
    dbHost: process.env.DB_HOST || "localhost",
    dbPort: Number(process.env.DB_PORT || 3306),
    dbUser: process.env.DB_USER || "root",
    dbPassword: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : "",
    dbName: process.env.DB_TEST_NAME || "amran_hospital_test"
};

let sharedDb;
let dbInitialized = false;

async function getTestDb() {
    if (!sharedDb) {
        // Ensure test database exists on MySQL
        const adminConn = await mysql.createConnection({
            host: TEST_DB_CONFIG.dbHost,
            port: TEST_DB_CONFIG.dbPort,
            user: TEST_DB_CONFIG.dbUser,
            password: TEST_DB_CONFIG.dbPassword
        });
        await adminConn.query(`CREATE DATABASE IF NOT EXISTS \`${TEST_DB_CONFIG.dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        await adminConn.end();

        sharedDb = createDatabase(TEST_DB_CONFIG);
        await sharedDb.initSchema();
        dbInitialized = true;
    }
    return sharedDb;
}

async function cleanDatabase(db) {
    await db.query("SET FOREIGN_KEY_CHECKS = 0");
    const tables = [
        "audit_events", "clinic_settings", "prescriptions", "clinical_notes",
        "visits", "appointments", "doctor_schedules", "services", "departments",
        "password_resets", "sessions", "patients", "users"
    ];
    for (const table of tables) {
        await db.query(`TRUNCATE TABLE \`${table}\``);
    }
    await db.query("SET FOREIGN_KEY_CHECKS = 1");
}

async function fixture(t) {
    const db = await getTestDb();
    await cleanDatabase(db);

    const resetMessages = [];
    const app = createApp({
        db,
        config: { nodeEnv: "test", cookieName: "test_session", sessionTtlHours: 8, resetTtlMinutes: 30 },
        mailer: {
            configured: true,
            async sendPasswordReset(email, token) {
                resetMessages.push({ email, token });
            }
        }
    });

    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    t.after(async () => {
        await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    });

    const sharedPasswordHash = await sharedPasswordHashPromise;

    async function addUser(email, role, name = email) {
        const id = randomUUID();
        const now = new Date().toISOString();
        await db.run(
            `INSERT INTO users (id, email, full_name, password_hash, role, active, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
            [id, email, name, sharedPasswordHash, role, now, now]
        );
        let patientId;
        if (role === "patient") {
            patientId = randomUUID();
            await db.run(
                `INSERT INTO patients (id, user_id, phone, address, date_of_birth, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [patientId, id, "555-0100", "123 Medical Way", "1990-01-01", now, now]
            );
        }
        return { id, patientId, email, role };
    }

    async function request(path, { method = "GET", cookie, body } = {}) {
        const response = await fetch(`${baseUrl}${path}`, {
            method,
            headers: {
                ...(cookie ? { Cookie: cookie } : {}),
                ...(body ? { "Content-Type": "application/json" } : {})
            },
            body: body ? JSON.stringify(body) : undefined
        });
        const data = response.status === 204 ? null : await response.json();
        return { response, data, cookie: response.headers.get("set-cookie")?.split(";")[0] };
    }

    async function login(user) {
        const { response, data, cookie } = await request("/api/v1/auth/login", {
            method: "POST",
            body: { email: user.email, password: PASSWORD }
        });
        assert.equal(response.status, 200, `Login failed: ${JSON.stringify(data)}`);
        return { data, cookie };
    }

    const admin = await addUser("admin@example.test", "admin");
    const receptionist = await addUser("front@example.test", "receptionist");
    const doctor = await addUser("doctor@example.test", "doctor");
    const patientA = await addUser("a@example.test", "patient");
    const patientB = await addUser("b@example.test", "patient");
    const otherDoctor = await addUser("other-doctor@example.test", "doctor");
    const departmentId = randomUUID();
    const serviceId = randomUUID();

    const now = new Date().toISOString();
    await db.run("INSERT INTO departments (id, name, created_at) VALUES (?, ?, ?)", [departmentId, "General", now]);
    await db.run(
        `INSERT INTO services (id, department_id, name, duration_minutes, active)
         VALUES (?, ?, ?, ?, 1)`,
        [serviceId, departmentId, "Consultation", 30]
    );
    await db.run(
        `INSERT INTO doctor_schedules (id, doctor_id, weekday, start_time, end_time)
         VALUES (?, ?, ?, ?, ?)`,
        [randomUUID(), doctor.id, 1, "09:00", "17:00"]
    );

    return { db, request, login, resetMessages, admin, receptionist, doctor, patientA, patientB, otherDoctor, serviceId };
}

test("registration hashes passwords and refuses client-selected roles", async (t) => {
    const f = await fixture(t);
    const created = await f.request("/api/v1/auth/register", {
        method: "POST",
        body: { email: "new@example.test", fullName: "New Patient", password: PASSWORD }
    });
    assert.equal(created.response.status, 201);
    const user = await f.db.get("SELECT password_hash, role FROM users WHERE email = ?", ["new@example.test"]);
    assert.equal(user.role, "patient");
    assert.notEqual(user.password_hash, PASSWORD);
    assert.ok(user.password_hash.startsWith("scrypt$"));

    const duplicate = await f.request("/api/v1/auth/register", {
        method: "POST",
        body: { email: "new@example.test", fullName: "Duplicate Patient", password: PASSWORD }
    });
    assert.equal(duplicate.response.status, 409);

    const attemptedRole = await f.request("/api/v1/auth/register", {
        method: "POST",
        body: { email: "role@example.test", fullName: "Role Attack", password: PASSWORD, role: "admin" }
    });
    assert.equal(attemptedRole.response.status, 400);
});

test("role middleware blocks patients from administration and logout revokes a session", async (t) => {
    const f = await fixture(t);
    const { cookie } = await f.login(f.patientA);
    const forbidden = await f.request("/api/v1/admin/users", { cookie });
    assert.equal(forbidden.response.status, 403);

    const roleChange = await f.request("/api/v1/patients/me", {
        method: "PATCH",
        cookie,
        body: { role: "admin" }
    });
    assert.equal(roleChange.response.status, 400);

    const loggedOut = await f.request("/api/v1/auth/logout", { method: "POST", cookie });
    assert.equal(loggedOut.response.status, 204);
    const afterLogout = await f.request("/api/v1/auth/me", { cookie });
    assert.equal(afterLogout.response.status, 401);
});

test("receptionists cannot access clinical records and admin responses expose no credentials", async (t) => {
    const f = await fixture(t);
    const receptionist = await f.login(f.receptionist);
    const forbiddenRecords = await f.request("/api/v1/patients/me/records", { cookie: receptionist.cookie });
    assert.equal(forbiddenRecords.response.status, 403);

    // Receptionist gets patients list, but sensitive fields like address, dateOfBirth, and age are stripped
    const patients = await f.request("/api/v1/admin/patients", { cookie: receptionist.cookie });
    assert.equal(patients.response.status, 200);
    assert.ok(patients.data.data.length > 0);
    assert.equal(patients.data.data.every((p) => p.address === undefined && p.dateOfBirth === undefined && p.age === undefined), true);

    const admin = await f.login(f.admin);
    const users = await f.request("/api/v1/admin/users", { cookie: admin.cookie });
    assert.equal(users.response.status, 200);
    assert.equal(users.data.data.some((user) => "password_hash" in user || "password" in user), false);

    const selfRoleChange = await f.request(`/api/v1/admin/users/${f.admin.id}/role`, {
        method: "PATCH",
        cookie: admin.cookie,
        body: { role: "doctor" }
    });
    assert.equal(selfRoleChange.response.status, 403);
});

test("deactivation revokes sessions immediately", async (t) => {
    const f = await fixture(t);
    const patient = await f.login(f.patientA);
    const admin = await f.login(f.admin);
    const deactivated = await f.request(`/api/v1/admin/users/${f.patientA.id}/activation`, {
        method: "PATCH",
        cookie: admin.cookie,
        body: { active: false }
    });
    assert.equal(deactivated.response.status, 200);
    assert.equal((await f.request("/api/v1/auth/me", { cookie: patient.cookie })).response.status, 401);
});

test("patients see only their own appointments and records", async (t) => {
    const f = await fixture(t);
    const appointmentId = randomUUID();
    const visitId = randomUUID();
    const now = new Date().toISOString();

    await f.db.run(
        `INSERT INTO appointments
         (id, patient_id, doctor_id, service_id, starts_at, ends_at, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'completed', ?, ?)`,
        [appointmentId, f.patientA.patientId, f.doctor.id, f.serviceId,
         "2030-01-07T10:00:00.000Z", "2030-01-07T10:30:00.000Z", now, now]
    );
    await f.db.run(
        `INSERT INTO visits (id, appointment_id, doctor_id, summary, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [visitId, appointmentId, f.doctor.id, "Private visit", now, now]
    );
    await f.db.run(
        `INSERT INTO clinical_notes (id, visit_id, doctor_id, diagnosis, body, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [randomUUID(), visitId, f.doctor.id, "Private diagnosis", "Private note", now, now]
    );

    const patientA = await f.login(f.patientA);
    const patientB = await f.login(f.patientB);
    const appointmentsA = await f.request("/api/v1/appointments", { cookie: patientA.cookie });
    const appointmentsB = await f.request("/api/v1/appointments", { cookie: patientB.cookie });
    assert.equal(appointmentsA.data.data.length, 1);
    assert.equal(appointmentsB.data.data.length, 0);

    const recordsA = await f.request("/api/v1/patients/me/records", { cookie: patientA.cookie });
    const recordsB = await f.request("/api/v1/patients/me/records", { cookie: patientB.cookie });
    assert.equal(recordsA.data.data[0].notes[0].diagnosis, "Private diagnosis");
    assert.equal(recordsB.data.data.length, 0);
});

test("doctor appointments cannot be double booked", async (t) => {
    const f = await fixture(t);
    const patientA = await f.login(f.patientA);
    const patientB = await f.login(f.patientB);
    const appointment = {
        doctorId: f.doctor.id,
        serviceId: f.serviceId,
        startsAt: "2030-01-07T10:00:00.000Z"
    };
    const first = await f.request("/api/v1/appointments", { method: "POST", cookie: patientA.cookie, body: appointment });
    assert.equal(first.response.status, 201, JSON.stringify(first.data));
    const conflict = await f.request("/api/v1/appointments", { method: "POST", cookie: patientB.cookie, body: appointment });
    assert.equal(conflict.response.status, 409);
    assert.equal(conflict.data.error.code, "APPOINTMENT_CONFLICT");
});

test("password reset is one-time and invalidates existing sessions", async (t) => {
    const f = await fixture(t);
    const { cookie } = await f.login(f.patientA);
    const requested = await f.request("/api/v1/auth/password-reset/request", {
        method: "POST",
        body: { email: f.patientA.email }
    });
    assert.equal(requested.response.status, 200);
    assert.equal(f.resetMessages.length, 1);

    const reset = await f.request("/api/v1/auth/password-reset/confirm", {
        method: "POST",
        body: { token: f.resetMessages[0].token, password: "a different secure password" }
    });
    assert.equal(reset.response.status, 204);
    assert.equal((await f.request("/api/v1/auth/me", { cookie })).response.status, 401);
    assert.equal((await f.request("/api/v1/auth/password-reset/confirm", {
        method: "POST",
        body: { token: f.resetMessages[0].token, password: "another different password" }
    })).response.status, 400);
});

test("doctors cannot access another doctor's patient records", async (t) => {
    const f = await fixture(t);
    const doctor = await f.login(f.otherDoctor);
    const response = await f.request(`/api/v1/doctor/patients/${f.patientA.patientId}/records`, { cookie: doctor.cookie });
    assert.equal(response.response.status, 404);
});

test("patient registration stores full demographics including age and admin views them", async (t) => {
    const f = await fixture(t);
    const reg = await f.request("/api/v1/auth/register", {
        method: "POST",
        body: {
            email: "fullpatient@example.test",
            fullName: "Full Profile Patient",
            password: PASSWORD,
            phone: "+251911223344",
            dateOfBirth: "2000-05-10",
            address: "Bole, Addis Ababa",
            emergencyContact: "Contact +251900000000"
        }
    });
    assert.equal(reg.response.status, 201, JSON.stringify(reg.data));
    assert.equal(typeof reg.data.data.age, "number");

    const admin = await f.login(f.admin);
    const patientsRes = await f.request("/api/v1/admin/patients?search=fullpatient", { cookie: admin.cookie });
    assert.equal(patientsRes.response.status, 200);
    assert.equal(patientsRes.data.data.length, 1);
    const found = patientsRes.data.data[0];
    assert.equal(found.fullName, "Full Profile Patient");
    assert.equal(found.phone, "+251911223344");
    assert.equal(found.address, "Bole, Addis Ababa");
    assert.equal(found.dateOfBirth, "2000-05-10");
    assert.equal(typeof found.age, "number");

    const overview = await f.request("/api/v1/admin/overview", { cookie: admin.cookie });
    assert.equal(overview.response.status, 200);
    assert.ok(overview.data.data.patientsTotal >= 3);

    const detail = await f.request(`/api/v1/admin/patients/${found.id}`, { cookie: admin.cookie });
    assert.equal(detail.response.status, 200);
    assert.equal(detail.data.data.email, "fullpatient@example.test");

    const patientLogin = await f.login({ email: "fullpatient@example.test" });
    const forbiddenDetail = await f.request(`/api/v1/admin/patients/${found.id}`, { cookie: patientLogin.cookie });
    assert.equal(forbiddenDetail.response.status, 403);
});

test("minimum 8-char password policy and dev password reset work cleanly", async (t) => {
    const f = await fixture(t);

    const tooShort = await f.request("/api/v1/auth/register", {
        method: "POST",
        body: { email: "short@example.test", fullName: "Short Pass", password: "1234567" }
    });
    assert.equal(tooShort.response.status, 400);

    const validEight = await f.request("/api/v1/auth/register", {
        method: "POST",
        body: { email: "eight@example.test", fullName: "Eight Pass", password: "Pass1234" }
    });
    assert.equal(validEight.response.status, 201);

    // Verify local dev password reset works even without SMTP configured
    const devApp = createApp({
        db: f.db,
        config: { nodeEnv: "development", cookieName: "test_session", sessionTtlHours: 8, resetTtlMinutes: 30, publicBaseUrl: "http://localhost:3000" },
        mailer: { configured: false }
    });
    const devServer = devApp.listen(0);
    await new Promise((resolve) => devServer.once("listening", resolve));
    t.after(async () => new Promise((resolve) => devServer.close(resolve)));

    const devBase = `http://127.0.0.1:${devServer.address().port}`;
    const resetReq = await fetch(`${devBase}/api/v1/auth/password-reset/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "eight@example.test" })
    });
    assert.equal(resetReq.status, 200);
    const resetJson = await resetReq.json();
    assert.ok(resetJson.data.devToken);

    const confirmRes = await fetch(`${devBase}/api/v1/auth/password-reset/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetJson.data.devToken, password: "NewPass8" })
    });
    assert.equal(confirmRes.status, 204);
});

test.after(async () => {
    if (sharedDb) {
        await sharedDb.close();
    }
});
