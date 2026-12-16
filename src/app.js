const express = require("express");
const { isDatabaseConstraint } = require("./database");
const { hashPassword, verifyPassword, validatePassword, newToken, tokenHash, randomUUID } = require("./security");

const ROLES = ["admin", "receptionist", "doctor", "patient"];
const APPOINTMENT_STATUSES = ["requested", "confirmed", "checked_in", "completed", "cancelled"];

class ApiError extends Error {
    constructor(status, code, message, details) {
        super(message);
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

function requireValue(value, label) {
    if (typeof value !== "string" || !value.trim()) throw new ApiError(400, "VALIDATION_ERROR", `${label} is required.`);
    return value.trim();
}

function emailValue(value) {
    const email = requireValue(value, "Email").toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new ApiError(400, "VALIDATION_ERROR", "Enter a valid email address.");
    }
    return email;
}

function pagination(query, defaultLimit = 25) {
    const limit = query.limit === undefined ? defaultLimit : Number(query.limit);
    const offset = query.offset === undefined ? 0 : Number(query.offset);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100 ||
        !Number.isInteger(offset) || offset < 0 || offset > 1_000_000) {
        throw new ApiError(400, "VALIDATION_ERROR", "limit must be 1-100 and offset must be a non-negative integer.");
    }
    return { limit, offset };
}

function validCalendarDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isoDateTime(value, label = "Date and time") {
    const match = typeof value === "string" &&
        /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(value);
    if (!match || !validCalendarDate(match[1]) || Number.isNaN(Date.parse(value))) {
        throw new ApiError(400, "VALIDATION_ERROR", `${label} must be an ISO-8601 timestamp with timezone.`);
    }
    return new Date(value).toISOString();
}

async function addAudit(executor, actorId, eventType, targetType = null, targetId = null, metadata = {}) {
    await executor.run(
        `INSERT INTO audit_events (id, actor_id, event_type, target_type, target_id, metadata, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [randomUUID(), actorId || null, eventType, targetType, targetId, JSON.stringify(metadata), new Date().toISOString()]
    );
}

function publicUser(user) {
    return {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        active: Boolean(user.active),
        createdAt: user.created_at
    };
}

function createRateLimiter({ windowMs, max }) {
    const attempts = new Map();
    return (req, res, next) => {
        const key = `${req.ip}:${req.path}`;
        const now = Date.now();
        let entry = attempts.get(key);
        if (!entry || entry.expiresAt <= now) {
            entry = { count: 0, expiresAt: now + windowMs };
            attempts.set(key, entry);
        }
        entry.count += 1;
        if (attempts.size > 10000) {
            for (const [storedKey, value] of attempts) if (value.expiresAt <= now) attempts.delete(storedKey);
        }
        res.set("RateLimit-Limit", String(max));
        res.set("RateLimit-Remaining", String(Math.max(0, max - entry.count)));
        if (entry.count > max) {
            return res.status(429).json({ error: { code: "RATE_LIMITED", message: "Too many requests. Try again later." } });
        }
        next();
    };
}

function createApp({ db, config = {}, mailer = { configured: false }, clock = () => new Date() }) {
    if (!db) throw new Error("A database connection is required.");
    const app = express();
    const cookieName = config.cookieName || "clinic_session";
    const sessionHours = Number(config.sessionTtlHours || 8);
    const resetMinutes = Number(config.resetTtlMinutes || 30);
    const isProduction = config.nodeEnv === "production";

    app.disable("x-powered-by");
    app.use((req, res, next) => {
        res.set({
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "no-referrer",
            "Cache-Control": "no-store"
        });
        next();
    });
    app.use(express.json({ limit: "32kb", strict: true }));
    app.use((req, res, next) => {
        if (!req.body) req.body = {};
        next();
    });
    app.use((req, res, next) => {
        const origin = req.get("origin");
        if (origin && config.appOrigin && origin !== config.appOrigin) {
            const devLoopbackMatch = !isProduction &&
                /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) &&
                /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(config.appOrigin) &&
                new URL(origin).port === new URL(config.appOrigin).port;
            if (!devLoopbackMatch) {
                return next(new ApiError(403, "ORIGIN_REJECTED", "Request origin is not allowed."));
            }
        }
        next();
    });

    function setSessionCookie(res, token, expiresAt) {
        res.cookie(cookieName, token, {
            httpOnly: true,
            secure: isProduction,
            sameSite: "strict",
            path: "/",
            expires: expiresAt
        });
    }

    function clearSessionCookie(res) {
        res.clearCookie(cookieName, { httpOnly: true, secure: isProduction, sameSite: "strict", path: "/" });
    }

    async function createSession(userId, res) {
        const token = newToken();
        const expiresAt = new Date(clock().getTime() + sessionHours * 60 * 60 * 1000);
        await db.run(
            "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
            [tokenHash(token), userId, expiresAt.toISOString(), clock().toISOString()]
        );
        setSessionCookie(res, token, expiresAt);
    }

    async function authenticate(req, res, next) {
        const token = req.cookies?.[cookieName] || readCookie(req.headers.cookie, cookieName);
        if (!token) return next(new ApiError(401, "AUTHENTICATION_REQUIRED", "Sign in to continue."));
        const row = await db.get(
            `SELECT s.token_hash, s.expires_at, u.id, u.email, u.full_name, u.role, u.active, u.created_at
             FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`,
            [tokenHash(token)]
        );
        if (!row || new Date(row.expires_at) <= clock() || !row.active) {
            if (row) await db.run("DELETE FROM sessions WHERE token_hash = ?", [row.token_hash]);
            clearSessionCookie(res);
            return next(new ApiError(401, "AUTHENTICATION_REQUIRED", "Sign in to continue."));
        }
        req.user = row;
        req.sessionHash = row.token_hash;
        next();
    }

    function allow(...roles) {
        return (req, res, next) => {
            if (!roles.includes(req.user.role)) {
                return next(new ApiError(403, "FORBIDDEN", "You do not have permission to perform this action."));
            }
            next();
        };
    }

    async function createUser(executor, { email, fullName, password, role, active = true, patient = {} }) {
        const id = randomUUID();
        const now = clock().toISOString();
        await executor.run(
            `INSERT INTO users (id, email, full_name, password_hash, role, active, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, email, fullName, password, role, active ? 1 : 0, now, now]
        );
        if (role === "patient") {
            const patientId = randomUUID();
            await executor.run(
                `INSERT INTO patients (id, user_id, phone, age, date_of_birth, address, emergency_contact, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [patientId, id, patient.phone || null, patient.age ?? null, patient.dateOfBirth || null, patient.address || null, patient.emergencyContact || null, now, now]
            );
        }
        return id;
    }

    async function getPatientByUser(executor, userId) {
        return await executor.get("SELECT id, user_id FROM patients WHERE user_id = ?", [userId]);
    }

    async function requirePatient(executor, userId) {
        const patient = await getPatientByUser(executor, userId);
        if (!patient) throw new ApiError(404, "PATIENT_NOT_FOUND", "Patient profile was not found.");
        return patient;
    }

    function computeAgeFromDob(dob) {
        if (!dob || !validCalendarDate(dob)) return null;
        const now = clock();
        const [year, month, day] = dob.split("-").map(Number);
        let age = now.getUTCFullYear() - year;
        const monthDiff = (now.getUTCMonth() + 1) - month;
        if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < day)) {
            age -= 1;
        }
        return age >= 0 && age <= 150 ? age : null;
    }

    function validatePatientBody(body, partial = false) {
        const allowed = ["phone", "age", "dateOfBirth", "address", "emergencyContact"];
        if (Object.keys(body).some((field) => !allowed.includes(field))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Only permitted patient profile fields may be updated.");
        }
        const values = {};
        for (const field of ["phone", "dateOfBirth", "address", "emergencyContact"]) {
            if (body[field] !== undefined || !partial) {
                const value = body[field];
                if (value !== undefined && value !== null && typeof value !== "string") {
                    throw new ApiError(400, "VALIDATION_ERROR", `${field} must be text.`);
                }
                if (field === "dateOfBirth" && value && !validCalendarDate(value)) {
                    throw new ApiError(400, "VALIDATION_ERROR", "dateOfBirth must use YYYY-MM-DD.");
                }
                if (field === "dateOfBirth" && value && new Date(`${value}T00:00:00Z`) > clock()) {
                    throw new ApiError(400, "VALIDATION_ERROR", "dateOfBirth cannot be in the future.");
                }
                const maxLength = field === "phone" ? 40 : field === "dateOfBirth" ? 10 : 500;
                if (typeof value === "string" && value.length > maxLength) {
                    throw new ApiError(400, "VALIDATION_ERROR", `${field} is too long.`);
                }
                values[field] = value?.trim() || null;
            }
        }
        if (body.age !== undefined || !partial) {
            const rawAge = body.age;
            if (rawAge === undefined || rawAge === null || rawAge === "") {
                values.age = null;
            } else {
                const parsedAge = Number(rawAge);
                if (!Number.isInteger(parsedAge) || parsedAge < 0 || parsedAge > 150) {
                    throw new ApiError(400, "VALIDATION_ERROR", "age must be a whole number between 0 and 150.");
                }
                values.age = parsedAge;
            }
        }
        if (values.dateOfBirth && (values.age === undefined || values.age === null)) {
            values.age = computeAgeFromDob(values.dateOfBirth);
        }
        return values;
    }

    async function patientView(executor, patientId) {
        return await executor.get(
            `SELECT p.id, p.user_id AS userId, u.full_name AS fullName, u.email, p.phone, p.age,
             p.date_of_birth AS dateOfBirth, p.address, p.emergency_contact AS emergencyContact
             FROM patients p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
            [patientId]
        );
    }

    async function dateWithinSchedule(executor, doctorId, startsAt, endsAt) {
        const start = new Date(startsAt);
        const end = new Date(endsAt);
        const date = startsAt.slice(0, 10);
        const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
        const schedules = await executor.all(
            `SELECT start_time AS startTime, end_time AS endTime FROM doctor_schedules
             WHERE doctor_id = ? AND weekday = ? AND (effective_from IS NULL OR effective_from <= ?)
             AND (effective_to IS NULL OR effective_to >= ?)`,
            [doctorId, weekday, date, date]
        );
        return schedules.some((schedule) => {
            const startTime = start.toISOString().slice(11, 16);
            const endTime = end.toISOString().slice(11, 16);
            return startTime >= schedule.startTime && endTime <= schedule.endTime;
        });
    }

    async function validateAppointmentSlot(executor, { doctorId, serviceId, startsAt, patientId, excludeId }) {
        const doctor = await executor.get("SELECT id FROM users WHERE id = ? AND role = 'doctor' AND active = 1", [doctorId]);
        const service = await executor.get("SELECT duration_minutes AS durationMinutes FROM services WHERE id = ? AND active = 1", [serviceId]);
        if (!doctor || !service) throw new ApiError(400, "INVALID_APPOINTMENT", "Choose an active doctor and service.");
        const start = new Date(startsAt);
        if (start <= clock()) throw new ApiError(400, "INVALID_APPOINTMENT", "Appointment must be in the future.");
        const end = new Date(start.getTime() + service.durationMinutes * 60_000).toISOString();
        const within = await dateWithinSchedule(executor, doctorId, startsAt, end);
        if (!within) {
            throw new ApiError(409, "OUTSIDE_AVAILABILITY", "The requested time is outside the doctor's schedule.");
        }
        const conflict = await executor.get(
            `SELECT a.id FROM appointments a
             WHERE (a.status IN ('requested', 'confirmed', 'checked_in') OR
                 (a.status = 'completed' AND a.ends_at > ?))
             AND (a.doctor_id = ? OR a.patient_id = ?)
             AND a.id != COALESCE(?, '')
             AND a.starts_at < ? AND a.ends_at > ? LIMIT 1`,
            [clock().toISOString(), doctorId, patientId, excludeId || null, end, startsAt]
        );
        if (conflict) throw new ApiError(409, "APPOINTMENT_CONFLICT", "The patient or doctor already has an appointment at that time.");
        return end;
    }

    async function appointmentList(executor, whereClause, args, orderBy = "a.starts_at ASC", limit, offset) {
        const limitClause = limit === undefined ? "" : "LIMIT ? OFFSET ?";
        const fullArgs = [...args, ...(limit === undefined ? [] : [Number(limit), Number(offset)])];
        return await executor.all(
            `SELECT a.id, a.patient_id AS patientId, a.doctor_id AS doctorId,
             a.service_id AS serviceId, a.starts_at AS startsAt, a.ends_at AS endsAt,
             a.status, a.reason, u.full_name AS patientName, p.phone AS patientPhone,
             d.full_name AS doctorName, s.name AS serviceName
             FROM appointments a JOIN patients p ON p.id = a.patient_id
             JOIN users u ON u.id = p.user_id JOIN users d ON d.id = a.doctor_id
             JOIN services s ON s.id = a.service_id ${whereClause}
             ORDER BY ${orderBy} ${limitClause}`,
            fullArgs
        );
    }

    const authLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 40 });

    app.post("/api/v1/auth/register", authLimit, async (req, res) => {
        if (req.body.role !== undefined || req.body.active !== undefined) {
            throw new ApiError(400, "VALIDATION_ERROR", "Public registration cannot set account roles or activation.");
        }
        const allowed = ["email", "fullName", "password", "phone", "age", "dateOfBirth", "address", "emergencyContact"];
        if (Object.keys(req.body).some((field) => !allowed.includes(field))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Registration contains unsupported fields.");
        }
        const email = emailValue(req.body.email);
        const fullName = requireValue(req.body.fullName, "Full name");
        if (fullName.length > 200) throw new ApiError(400, "VALIDATION_ERROR", "Full name is too long.");
        validatePassword(req.body.password);
        const patient = validatePatientBody(Object.fromEntries(Object.entries(req.body)
            .filter(([field]) => ["phone", "age", "dateOfBirth", "address", "emergencyContact"].includes(field))), true);

        const existing = await db.get("SELECT id FROM users WHERE email = ?", [email]);
        if (existing) {
            throw new ApiError(409, "EMAIL_IN_USE", "An account with that email already exists.");
        }

        const passwordHash = await hashPassword(req.body.password);
        let id;
        try {
            id = await db.withTransaction(async (tx) => {
                return await createUser(tx, { email, fullName, password: passwordHash, role: "patient", patient });
            });
        } catch (error) {
            if (isDatabaseConstraint(error)) throw new ApiError(409, "EMAIL_IN_USE", "An account with that email already exists.");
            throw error;
        }

        await addAudit(db, id, "account.registered", "user", id);
        res.status(201).json({
            data: {
                id,
                email,
                fullName,
                role: "patient",
                phone: patient.phone ?? null,
                age: patient.age ?? null,
                dateOfBirth: patient.dateOfBirth ?? null,
                address: patient.address ?? null
            }
        });
    });

    app.post("/api/v1/auth/login", authLimit, async (req, res) => {
        const email = emailValue(req.body.email);
        if (typeof req.body.password !== "string") throw new ApiError(400, "VALIDATION_ERROR", "Password is required.");
        const user = await db.get("SELECT * FROM users WHERE email = ?", [email]);
        if (!user || !(await verifyPassword(req.body.password, user.password_hash))) {
            await addAudit(db, null, "auth.login_failed");
            throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
        }
        if (!user.active) {
            await addAudit(db, user.id, "auth.login_blocked", "user", user.id);
            throw new ApiError(403, "ACCOUNT_INACTIVE", "This account is inactive.");
        }
        await createSession(user.id, res);
        await addAudit(db, user.id, "auth.login", "user", user.id);
        res.json({ data: { user: publicUser(user) } });
    });

    app.post("/api/v1/auth/logout", authenticate, async (req, res) => {
        await db.run("DELETE FROM sessions WHERE token_hash = ?", [req.sessionHash]);
        await addAudit(db, req.user.id, "auth.logout", "user", req.user.id);
        clearSessionCookie(res);
        res.status(204).end();
    });

    app.get("/api/v1/auth/me", authenticate, (req, res) => res.json({ data: { user: publicUser(req.user) } }));

    app.post("/api/v1/auth/password-reset/request", authLimit, async (req, res) => {
        const email = emailValue(req.body.email);
        if (!mailer.configured && isProduction) {
            throw new ApiError(503, "EMAIL_UNAVAILABLE", "Password reset email is temporarily unavailable.");
        }
        const user = await db.get("SELECT id, email FROM users WHERE email = ? AND active = 1", [email]);
        let devResetInfo = null;
        if (user) {
            const token = newToken();
            const expiresAt = new Date(clock().getTime() + resetMinutes * 60_000).toISOString();
            await db.withTransaction(async (tx) => {
                await tx.run("DELETE FROM password_resets WHERE expires_at <= ? OR used_at IS NOT NULL", [clock().toISOString()]);
                await tx.run("DELETE FROM password_resets WHERE user_id = ?", [user.id]);
                await tx.run("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)", [
                    tokenHash(token), user.id, expiresAt
                ]);
            });
            if (mailer.configured) {
                await mailer.sendPasswordReset(user.email, token);
            } else {
                const baseUrl = config.publicBaseUrl || `http://localhost:${config.port || 3000}`;
                const resetUrl = new URL("/reset-password.html", baseUrl);
                resetUrl.searchParams.set("token", token);
                console.log(`[DEV PASSWORD RESET] Reset link for ${user.email}: ${resetUrl.toString()}`);
                devResetInfo = { devMode: true, devToken: token, devResetUrl: resetUrl.toString() };
            }
            await addAudit(db, user.id, "auth.password_reset_requested", "user", user.id);
        }
        res.json({
            data: {
                message: mailer.configured
                    ? "If an active account exists, password reset instructions have been sent."
                    : "Reset request processed. Use the reset link below to set a new password.",
                ...(devResetInfo || {})
            }
        });
    });

    app.post("/api/v1/auth/password-reset/confirm", authLimit, async (req, res) => {
        const token = requireValue(req.body.token, "Reset token");
        validatePassword(req.body.password);
        const passwordReset = await db.get(
            `SELECT token_hash, user_id FROM password_resets
             WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`,
            [tokenHash(token), clock().toISOString()]
        );
        if (!passwordReset) throw new ApiError(400, "INVALID_RESET_TOKEN", "The reset token is invalid or expired.");
        const passwordHash = await hashPassword(req.body.password);
        await db.withTransaction(async (tx) => {
            const claimed = await tx.run(
                `UPDATE password_resets SET used_at = ?
                 WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`,
                [clock().toISOString(), passwordReset.token_hash, clock().toISOString()]
            );
            if (claimed.changes !== 1) throw new ApiError(400, "INVALID_RESET_TOKEN", "The reset token is invalid or expired.");
            await tx.run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", [
                passwordHash, clock().toISOString(), passwordReset.user_id
            ]);
            await tx.run("DELETE FROM sessions WHERE user_id = ?", [passwordReset.user_id]);
            await addAudit(tx, passwordReset.user_id, "auth.password_reset", "user", passwordReset.user_id);
        });
        res.status(204).end();
    });

    app.post("/api/v1/auth/password", authenticate, async (req, res) => {
        if (typeof req.body.currentPassword !== "string") throw new ApiError(400, "VALIDATION_ERROR", "Current password is required.");
        const user = await db.get("SELECT password_hash FROM users WHERE id = ?", [req.user.id]);
        if (!(await verifyPassword(req.body.currentPassword, user.password_hash))) {
            throw new ApiError(401, "INVALID_CREDENTIALS", "Current password is incorrect.");
        }
        validatePassword(req.body.newPassword);
        const passwordHash = await hashPassword(req.body.newPassword);
        await db.run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", [passwordHash, clock().toISOString(), req.user.id]);
        await db.run("DELETE FROM sessions WHERE user_id = ?", [req.user.id]);
        await addAudit(db, req.user.id, "auth.password_changed", "user", req.user.id);
        clearSessionCookie(res);
        res.status(204).end();
    });

    // Admin endpoints
    app.get("/api/v1/admin/users", authenticate, allow("admin"), async (req, res) => {
        const role = req.query.role;
        if (role && !ROLES.includes(role)) throw new ApiError(400, "VALIDATION_ERROR", "Unknown role filter.");
        const { limit, offset } = pagination(req.query);
        const countRow = await db.get(
            `SELECT COUNT(*) AS count FROM users ${role ? "WHERE role = ?" : ""}`,
            role ? [role] : []
        );
        const total = Number(countRow.count);
        const users = (await db.all(
            `SELECT id, email, full_name, role, active, created_at FROM users
             ${role ? "WHERE role = ?" : ""} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
            role ? [role, limit, offset] : [limit, offset]
        )).map(publicUser);
        res.json({ data: users, pagination: { limit, offset, total } });
    });

    app.post("/api/v1/admin/staff", authenticate, allow("admin"), async (req, res) => {
        if (Object.keys(req.body).some((field) => !["role", "email", "fullName", "password"].includes(field))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Staff account contains unsupported fields.");
        }
        const role = requireValue(req.body.role, "Role");
        if (!["admin", "receptionist", "doctor"].includes(role)) throw new ApiError(400, "VALIDATION_ERROR", "Staff role must be admin, receptionist, or doctor.");
        const email = emailValue(req.body.email);
        const fullName = requireValue(req.body.fullName, "Full name");
        if (fullName.length > 200) throw new ApiError(400, "VALIDATION_ERROR", "Full name is too long.");
        validatePassword(req.body.password);
        const passwordHash = await hashPassword(req.body.password);
        let id;
        try {
            id = await db.withTransaction(async (tx) => {
                return await createUser(tx, { email, fullName, password: passwordHash, role });
            });
        } catch (error) {
            if (isDatabaseConstraint(error)) throw new ApiError(409, "EMAIL_IN_USE", "An account with that email already exists.");
            throw error;
        }
        await addAudit(db, req.user.id, "user.staff_created", "user", id, { role });
        res.status(201).json({ data: { id, email, fullName, role, active: true } });
    });

    app.patch("/api/v1/admin/users/:id/role", authenticate, allow("admin"), async (req, res) => {
        if (Object.keys(req.body).some((field) => field !== "role")) {
            throw new ApiError(400, "VALIDATION_ERROR", "Only role may be changed by this endpoint.");
        }
        const role = requireValue(req.body.role, "Role");
        if (!ROLES.includes(role)) throw new ApiError(400, "VALIDATION_ERROR", "Unknown role.");
        if (req.params.id === req.user.id) throw new ApiError(403, "SELF_ROLE_CHANGE", "You cannot change your own role.");
        let previousRole;
        await db.withTransaction(async (tx) => {
            const user = await tx.get("SELECT id, role FROM users WHERE id = ?", [req.params.id]);
            if (!user) throw new ApiError(404, "NOT_FOUND", "User was not found.");
            previousRole = user.role;
            if (user.role === "patient" && role !== "patient") throw new ApiError(400, "INVALID_ROLE_CHANGE", "Patient accounts cannot be converted to staff accounts.");
            if (user.role !== "patient" && role === "patient") throw new ApiError(400, "INVALID_ROLE_CHANGE", "Staff accounts cannot be converted to patient accounts.");
            if (user.role === "admin" && role !== "admin") {
                const adminCount = await tx.get("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND active = 1");
                if (Number(adminCount.count) <= 1) {
                    throw new ApiError(409, "LAST_ADMIN", "The last active admin cannot be demoted.");
                }
            }
            await tx.run("UPDATE users SET role = ?, updated_at = ? WHERE id = ?", [role, clock().toISOString(), user.id]);
        });
        await addAudit(db, req.user.id, "user.role_changed", "user", req.params.id, { from: previousRole, to: role });
        res.json({ data: { id: req.params.id, role } });
    });

    app.patch("/api/v1/admin/users/:id/activation", authenticate, allow("admin"), async (req, res) => {
        if (Object.keys(req.body).some((field) => field !== "active")) {
            throw new ApiError(400, "VALIDATION_ERROR", "Only account activation may be changed by this endpoint.");
        }
        if (req.params.id === req.user.id) throw new ApiError(403, "SELF_DEACTIVATION", "You cannot change your own activation status.");
        if (typeof req.body.active !== "boolean") throw new ApiError(400, "VALIDATION_ERROR", "active must be a boolean.");
        await db.withTransaction(async (tx) => {
            const user = await tx.get("SELECT id, active, role FROM users WHERE id = ?", [req.params.id]);
            if (!user) throw new ApiError(404, "NOT_FOUND", "User was not found.");
            if (user.role === "admin" && user.active && !req.body.active) {
                const adminCount = await tx.get("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND active = 1");
                if (Number(adminCount.count) <= 1) {
                    throw new ApiError(409, "LAST_ADMIN", "The last active admin cannot be deactivated.");
                }
            }
            await tx.run("UPDATE users SET active = ?, updated_at = ? WHERE id = ?", [req.body.active ? 1 : 0, clock().toISOString(), user.id]);
            if (!req.body.active) await tx.run("DELETE FROM sessions WHERE user_id = ?", [user.id]);
        });
        await addAudit(db, req.user.id, req.body.active ? "user.activated" : "user.deactivated", "user", req.params.id);
        res.json({ data: { id: req.params.id, active: req.body.active } });
    });

    app.get("/api/v1/admin/audit-events", authenticate, allow("admin"), async (req, res) => {
        const { limit, offset } = pagination(req.query, 50);
        const countRow = await db.get("SELECT COUNT(*) AS count FROM audit_events");
        const total = Number(countRow.count);
        const events = (await db.all(
            `SELECT id, actor_id AS actorId, event_type AS eventType,
             target_type AS targetType, target_id AS targetId, metadata, created_at AS createdAt
             FROM audit_events ORDER BY created_at DESC LIMIT ? OFFSET ?`,
            [limit, offset]
        )).map((event) => ({ ...event, metadata: typeof event.metadata === "string" ? JSON.parse(event.metadata) : event.metadata }));
        res.json({ data: events, pagination: { limit, offset, total } });
    });

    app.get("/api/v1/admin/settings", authenticate, allow("admin"), async (req, res) => {
        const settings = await db.all("SELECT setting_key AS `key`, setting_value AS `value` FROM clinic_settings ORDER BY setting_key");
        res.json({ data: Object.fromEntries(settings.map(({ key, value }) => [key, value])) });
    });

    app.put("/api/v1/admin/settings/:key", authenticate, allow("admin"), async (req, res) => {
        if (Object.keys(req.body).some((field) => field !== "value")) {
            throw new ApiError(400, "VALIDATION_ERROR", "Only a setting value may be updated.");
        }
        const key = requireValue(req.params.key, "Setting key");
        const value = requireValue(req.body.value, "Setting value");
        if (!/^[a-z][a-z0-9_.-]{1,63}$/.test(key) || value.length > 1000) throw new ApiError(400, "VALIDATION_ERROR", "Invalid setting key or value.");
        await db.run(
            `INSERT INTO clinic_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = VALUES(updated_at)`,
            [key, value, clock().toISOString()]
        );
        await addAudit(db, req.user.id, "clinic.setting_changed", "setting", key);
        res.json({ data: { key, value } });
    });

    app.get("/api/v1/admin/departments", authenticate, allow("admin"), async (req, res) => {
        res.json({ data: await db.all("SELECT id, name, description, active FROM departments ORDER BY name") });
    });

    app.get("/api/v1/departments", authenticate, allow("admin", "receptionist", "doctor", "patient"), async (req, res) => {
        res.json({ data: await db.all("SELECT id, name, description FROM departments WHERE active = 1 ORDER BY name") });
    });

    app.post("/api/v1/admin/departments", authenticate, allow("admin"), async (req, res) => {
        const name = requireValue(req.body.name, "Name");
        if (name.length > 200 || (req.body.description !== undefined &&
            (typeof req.body.description !== "string" || req.body.description.length > 2000))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Department name or description is invalid.");
        }
        const id = randomUUID();
        await db.run("INSERT INTO departments (id, name, description, created_at) VALUES (?, ?, ?, ?)", [
            id, name, req.body.description || null, clock().toISOString()
        ]);
        await addAudit(db, req.user.id, "department.created", "department", id);
        res.status(201).json({ data: { id, name, description: req.body.description || null, active: true } });
    });

    app.patch("/api/v1/admin/departments/:id", authenticate, allow("admin"), async (req, res) => {
        if (Object.keys(req.body).some((field) => !["name", "description", "active"].includes(field))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Department contains unsupported fields.");
        }
        const department = await db.get("SELECT id FROM departments WHERE id = ?", [req.params.id]);
        if (!department) throw new ApiError(404, "NOT_FOUND", "Department was not found.");
        const changes = {};
        if (req.body.name !== undefined) changes.name = requireValue(req.body.name, "Name");
        if (req.body.description !== undefined && req.body.description !== null &&
            (typeof req.body.description !== "string" || req.body.description.length > 2000)) {
            throw new ApiError(400, "VALIDATION_ERROR", "description must be text.");
        }
        if (req.body.description !== undefined) changes.description = req.body.description;
        if (req.body.active !== undefined) {
            if (typeof req.body.active !== "boolean") throw new ApiError(400, "VALIDATION_ERROR", "active must be a boolean.");
            changes.active = req.body.active ? 1 : 0;
        }
        if (!Object.keys(changes).length) throw new ApiError(400, "VALIDATION_ERROR", "Provide at least one department field to update.");
        const columns = Object.keys(changes);
        await db.withTransaction(async (tx) => {
            await tx.run(
                `UPDATE departments SET ${columns.map((column) => `${column} = ?`).join(", ")} WHERE id = ?`,
                [...columns.map((column) => changes[column]), department.id]
            );
        });
        await addAudit(db, req.user.id, "department.updated", "department", department.id);
        res.json({ data: await db.get("SELECT id, name, description, active FROM departments WHERE id = ?", [department.id]) });
    });

    app.get("/api/v1/admin/services", authenticate, allow("admin"), async (req, res) => {
        res.json({
            data: await db.all(
                `SELECT s.id, s.department_id AS departmentId, s.name, s.description,
                 s.duration_minutes AS durationMinutes, s.active FROM services s ORDER BY s.name`
            )
        });
    });

    app.get("/api/v1/services", authenticate, allow("admin", "receptionist", "doctor", "patient"), async (req, res) => {
        res.json({
            data: await db.all(
                `SELECT id, department_id AS departmentId, name, description,
                 duration_minutes AS durationMinutes FROM services WHERE active = 1 ORDER BY name`
            )
        });
    });

    app.post("/api/v1/admin/services", authenticate, allow("admin"), async (req, res) => {
        const departmentId = requireValue(req.body.departmentId, "Department");
        const name = requireValue(req.body.name, "Name");
        if (Object.keys(req.body).some((field) => !["departmentId", "name", "description", "durationMinutes"].includes(field))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Service contains unsupported fields.");
        }
        if (name.length > 200 || (req.body.description !== undefined &&
            (typeof req.body.description !== "string" || req.body.description.length > 2000))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Service name or description is invalid.");
        }
        const duration = Number(req.body.durationMinutes);
        if (!Number.isInteger(duration) || duration < 5 || duration > 480) throw new ApiError(400, "VALIDATION_ERROR", "durationMinutes must be between 5 and 480.");
        const id = randomUUID();
        await db.run(
            `INSERT INTO services (id, department_id, name, description, duration_minutes)
             VALUES (?, ?, ?, ?, ?)`,
            [id, departmentId, name, req.body.description || null, duration]
        );
        await addAudit(db, req.user.id, "service.created", "service", id);
        res.status(201).json({ data: { id, departmentId, name, durationMinutes: duration } });
    });

    app.patch("/api/v1/admin/services/:id", authenticate, allow("admin"), async (req, res) => {
        if (Object.keys(req.body).some((field) => !["name", "departmentId", "durationMinutes", "description", "active"].includes(field))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Service contains unsupported fields.");
        }
        const service = await db.get("SELECT id FROM services WHERE id = ?", [req.params.id]);
        if (!service) throw new ApiError(404, "NOT_FOUND", "Service was not found.");
        const changes = {};
        if (req.body.name !== undefined) changes.name = requireValue(req.body.name, "Name");
        if (req.body.departmentId !== undefined) {
            if (!(await db.get("SELECT id FROM departments WHERE id = ?", [req.body.departmentId]))) {
                throw new ApiError(400, "VALIDATION_ERROR", "Department was not found.");
            }
            changes.department_id = req.body.departmentId;
        }
        if (req.body.durationMinutes !== undefined) {
            const duration = Number(req.body.durationMinutes);
            if (!Number.isInteger(duration) || duration < 5 || duration > 480) {
                throw new ApiError(400, "VALIDATION_ERROR", "durationMinutes must be between 5 and 480.");
            }
            changes.duration_minutes = duration;
        }
        if (req.body.description !== undefined) {
            if (req.body.description !== null &&
                (typeof req.body.description !== "string" || req.body.description.length > 2000)) {
                throw new ApiError(400, "VALIDATION_ERROR", "description must be text.");
            }
            changes.description = req.body.description;
        }
        if (req.body.active !== undefined) {
            if (typeof req.body.active !== "boolean") throw new ApiError(400, "VALIDATION_ERROR", "active must be a boolean.");
            changes.active = req.body.active ? 1 : 0;
        }
        if (!Object.keys(changes).length) throw new ApiError(400, "VALIDATION_ERROR", "Provide at least one service field to update.");
        const columns = Object.keys(changes);
        await db.withTransaction(async (tx) => {
            await tx.run(
                `UPDATE services SET ${columns.map((column) => `${column} = ?`).join(", ")} WHERE id = ?`,
                [...columns.map((column) => changes[column]), service.id]
            );
        });
        await addAudit(db, req.user.id, "service.updated", "service", service.id);
        res.json({
            data: await db.get(
                `SELECT id, department_id AS departmentId, name, description,
                 duration_minutes AS durationMinutes, active FROM services WHERE id = ?`,
                [service.id]
            )
        });
    });

    app.get("/api/v1/doctors", authenticate, allow("admin", "receptionist", "doctor", "patient"), async (req, res) => {
        res.json({
            data: await db.all(
                `SELECT id, full_name AS fullName FROM users
                 WHERE role = 'doctor' AND active = 1 ORDER BY full_name`
            )
        });
    });

    app.get("/api/v1/admin/schedules", authenticate, allow("admin"), async (req, res) => {
        res.json({
            data: await db.all(
                `SELECT id, doctor_id AS doctorId, weekday, start_time AS startTime,
                 end_time AS endTime, effective_from AS effectiveFrom, effective_to AS effectiveTo
                 FROM doctor_schedules ORDER BY doctor_id, weekday, start_time`
            )
        });
    });

    // Admin overview metrics
    app.get("/api/v1/admin/overview", authenticate, allow("admin"), async (req, res) => {
        const [patientStats] = await db.query(
            "SELECT COUNT(*) AS total, SUM(CASE WHEN u.active = 1 THEN 1 ELSE 0 END) AS activeCount FROM patients p JOIN users u ON u.id = p.user_id"
        );
        const staffRows = await db.all(
            "SELECT role, COUNT(*) AS count FROM users WHERE role != 'patient' AND active = 1 GROUP BY role"
        );
        const apptRows = await db.all(
            "SELECT status, COUNT(*) AS count FROM appointments GROUP BY status"
        );
        const [deptStats] = await db.query("SELECT COUNT(*) AS count FROM departments WHERE active = 1");
        const [serviceStats] = await db.query("SELECT COUNT(*) AS count FROM services WHERE active = 1");

        const staffByRole = Object.fromEntries(staffRows.map((r) => [r.role, Number(r.count)]));
        const appointmentsByStatus = Object.fromEntries(apptRows.map((r) => [r.status, Number(r.count)]));
        const appointmentsTotal = apptRows.reduce((sum, r) => sum + Number(r.count), 0);

        res.json({
            data: {
                patientsTotal: Number(patientStats?.total || 0),
                patientsActive: Number(patientStats?.activeCount || 0),
                staffTotal: (staffByRole.admin || 0) + (staffByRole.doctor || 0) + (staffByRole.receptionist || 0),
                staffByRole,
                appointmentsTotal,
                appointmentsByStatus,
                departmentsActive: Number(deptStats?.count || 0),
                servicesActive: Number(serviceStats?.count || 0)
            }
        });
    });

    // Patients management
    app.get("/api/v1/admin/patients", authenticate, allow("admin", "receptionist"), async (req, res) => {
        if (typeof req.query.search === "string" && req.query.search.length > 100) {
            throw new ApiError(400, "VALIDATION_ERROR", "search must be at most 100 characters.");
        }
        const search = typeof req.query.search === "string" && req.query.search.trim() ? `%${req.query.search.trim().slice(0, 100)}%` : null;
        const { limit, offset } = pagination(req.query);
        const countRow = await db.get(
            `SELECT COUNT(*) AS count FROM patients p JOIN users u ON u.id = p.user_id
             ${search ? "WHERE u.full_name LIKE ? OR u.email LIKE ? OR p.phone LIKE ?" : ""}`,
            search ? [search, search, search] : []
        );
        const total = Number(countRow.count);
        const patients = await db.all(
            `SELECT p.id, p.user_id AS userId, u.full_name AS fullName, u.email, p.phone, p.age,
             p.date_of_birth AS dateOfBirth, p.address, p.emergency_contact AS emergencyContact,
             u.active, p.created_at AS createdAt
             FROM patients p JOIN users u ON u.id = p.user_id
             ${search ? "WHERE u.full_name LIKE ? OR u.email LIKE ? OR p.phone LIKE ?" : ""}
             ORDER BY p.created_at DESC, u.full_name ASC LIMIT ? OFFSET ?`,
            search ? [search, search, search, limit, offset] : [limit, offset]
        );
        await addAudit(db, req.user.id, "patient.list_accessed", "patient");
        // Enforce receptionist restriction: access only basic patient details
        const data = req.user.role === "receptionist"
            ? patients.map(({ dateOfBirth, address, emergencyContact, age, active, createdAt, ...basic }) => basic)
            : patients.map((p) => ({ ...p, active: Boolean(p.active) }));
        res.json({ data, pagination: { limit, offset, total } });
    });

    app.get("/api/v1/admin/patients/:id", authenticate, allow("admin"), async (req, res) => {
        const patient = await db.get(
            `SELECT p.id, p.user_id AS userId, u.full_name AS fullName, u.email, p.phone, p.age,
             p.date_of_birth AS dateOfBirth, p.address, p.emergency_contact AS emergencyContact,
             u.active, p.created_at AS createdAt, p.updated_at AS updatedAt
             FROM patients p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
            [req.params.id]
        );
        if (!patient) throw new ApiError(404, "PATIENT_NOT_FOUND", "Patient was not found.");
        const appointments = await appointmentList(db, "WHERE a.patient_id = ?", [patient.id], "a.starts_at DESC", 20, 0);
        await addAudit(db, req.user.id, "patient.detail_accessed", "patient", patient.id);
        res.json({ data: { ...patient, active: Boolean(patient.active), appointments } });
    });

    app.post("/api/v1/reception/patients", authenticate, allow("receptionist"), async (req, res) => {
        const email = emailValue(req.body.email);
        const fullName = requireValue(req.body.fullName, "Full name");
        if (fullName.length > 200) throw new ApiError(400, "VALIDATION_ERROR", "Full name is too long.");
        const allowed = ["email", "fullName", "password", "phone", "age", "dateOfBirth", "address", "emergencyContact"];
        if (Object.keys(req.body).some((field) => !allowed.includes(field))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Patient account contains unsupported fields.");
        }
        const patient = validatePatientBody(Object.fromEntries(Object.entries(req.body)
            .filter(([field]) => ["phone", "age", "dateOfBirth", "address", "emergencyContact"].includes(field))), true);
        const temporaryPassword = req.body.password;
        validatePassword(temporaryPassword);
        let id;
        try {
            id = await db.withTransaction(async (tx) => {
                return await createUser(tx, { email, fullName, password: await hashPassword(temporaryPassword), role: "patient", patient });
            });
        } catch (error) {
            if (isDatabaseConstraint(error)) throw new ApiError(409, "EMAIL_IN_USE", "An account with that email already exists.");
            throw error;
        }
        const patientProfile = await getPatientByUser(db, id);
        await addAudit(db, req.user.id, "patient.created_by_reception", "patient", patientProfile.id);
        res.status(201).json({ data: await patientView(db, patientProfile.id) });
    });

    app.get("/api/v1/patients/me", authenticate, allow("patient"), async (req, res) => {
        const patient = await requirePatient(db, req.user.id);
        res.json({ data: await patientView(db, patient.id) });
    });

    app.patch("/api/v1/patients/me", authenticate, allow("patient"), async (req, res) => {
        const patient = await requirePatient(db, req.user.id);
        const updates = validatePatientBody(req.body, true);
        const allowed = Object.keys(updates);
        if (allowed.length === 0) throw new ApiError(400, "VALIDATION_ERROR", "Provide at least one profile field.");
        const columns = { phone: "phone", age: "age", dateOfBirth: "date_of_birth", address: "address", emergencyContact: "emergency_contact" };
        const assignments = allowed.map((field) => `${columns[field]} = ?`).join(", ");
        await db.run(
            `UPDATE patients SET ${assignments}, updated_at = ? WHERE id = ?`,
            [...allowed.map((field) => updates[field]), clock().toISOString(), patient.id]
        );
        await addAudit(db, req.user.id, "patient.profile_updated", "patient", patient.id);
        res.json({ data: await patientView(db, patient.id) });
    });

    app.patch("/api/v1/reception/patients/:id", authenticate, allow("receptionist"), async (req, res) => {
        const patient = await db.get("SELECT id, user_id AS userId FROM patients WHERE id = ?", [req.params.id]);
        if (!patient) throw new ApiError(404, "NOT_FOUND", "Patient was not found.");
        const allowed = ["phone", "age", "dateOfBirth", "address", "emergencyContact", "fullName", "email"];
        if (Object.keys(req.body).some((field) => !allowed.includes(field))) {
            throw new ApiError(400, "VALIDATION_ERROR", "Only permitted patient demographic/contact fields may be updated.");
        }
        const demographics = Object.fromEntries(Object.entries(req.body)
            .filter(([field]) => ["phone", "age", "dateOfBirth", "address", "emergencyContact"].includes(field)));
        const updates = validatePatientBody(demographics, true);
        const fullName = req.body.fullName === undefined ? undefined : requireValue(req.body.fullName, "Full name");
        const email = req.body.email === undefined ? undefined : emailValue(req.body.email);
        if (fullName && fullName.length > 200) throw new ApiError(400, "VALIDATION_ERROR", "Full name is too long.");
        if (!Object.keys(updates).length && fullName === undefined && email === undefined) {
            throw new ApiError(400, "VALIDATION_ERROR", "Provide profile fields to update.");
        }
        const columns = { phone: "phone", age: "age", dateOfBirth: "date_of_birth", address: "address", emergencyContact: "emergency_contact" };
        const fields = Object.keys(updates);
        await db.withTransaction(async (tx) => {
            if (fullName !== undefined || email !== undefined) {
                await tx.run(
                    "UPDATE users SET full_name = COALESCE(?, full_name), email = COALESCE(?, email), updated_at = ? WHERE id = ?",
                    [fullName ?? null, email ?? null, clock().toISOString(), patient.userId]
                );
            }
            if (fields.length) {
                await tx.run(
                    `UPDATE patients SET ${fields.map((field) => `${columns[field]} = ?`).join(", ")}, updated_at = ? WHERE id = ?`,
                    [...fields.map((field) => updates[field]), clock().toISOString(), patient.id]
                );
            }
        });
        await addAudit(db, req.user.id, "patient.demographics_updated", "patient", patient.id);
        res.json({ data: await patientView(db, patient.id) });
    });

    app.get("/api/v1/doctors/:doctorId/availability", authenticate, async (req, res) => {
        if (!["admin", "receptionist", "patient"].includes(req.user.role) &&
            !(req.user.role === "doctor" && req.user.id === req.params.doctorId)) {
            throw new ApiError(403, "FORBIDDEN", "You cannot view this doctor's availability.");
        }
        const date = requireValue(req.query.date, "Date");
        if (!validCalendarDate(date)) throw new ApiError(400, "VALIDATION_ERROR", "date must use YYYY-MM-DD.");
        const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
        const schedules = await db.all(
            `SELECT start_time AS startTime, end_time AS endTime FROM doctor_schedules
             WHERE doctor_id = ? AND weekday = ? AND (effective_from IS NULL OR effective_from <= ?)
             AND (effective_to IS NULL OR effective_to >= ?)`,
            [req.params.doctorId, weekday, date, date]
        );
        res.json({ data: schedules });
    });

    app.post("/api/v1/admin/schedules", authenticate, allow("admin"), async (req, res) => {
        const doctorId = requireValue(req.body.doctorId, "Doctor");
        const weekday = Number(req.body.weekday);
        const startTime = requireValue(req.body.startTime, "Start time");
        const endTime = requireValue(req.body.endTime, "End time");
        const effectiveFrom = req.body.effectiveFrom ?? null;
        const effectiveTo = req.body.effectiveTo ?? null;
        if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6 ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
            startTime >= endTime) throw new ApiError(400, "VALIDATION_ERROR", "Invalid weekday or schedule times.");
        if ((effectiveFrom !== null && !validCalendarDate(effectiveFrom)) ||
            (effectiveTo !== null && !validCalendarDate(effectiveTo)) ||
            (effectiveFrom && effectiveTo && effectiveFrom > effectiveTo)) {
            throw new ApiError(400, "VALIDATION_ERROR", "Invalid schedule effective date range.");
        }
        if (!(await db.get("SELECT id FROM users WHERE id = ? AND role = 'doctor'", [doctorId]))) {
            throw new ApiError(400, "VALIDATION_ERROR", "doctorId must refer to a doctor.");
        }
        const id = randomUUID();
        await db.run(
            `INSERT INTO doctor_schedules (id, doctor_id, weekday, start_time, end_time, effective_from, effective_to)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [id, doctorId, weekday, startTime, endTime, effectiveFrom, effectiveTo]
        );
        await addAudit(db, req.user.id, "doctor.schedule_created", "schedule", id);
        res.status(201).json({ data: { id, doctorId, weekday, startTime, endTime } });
    });

    app.patch("/api/v1/admin/schedules/:id", authenticate, allow("admin"), async (req, res) => {
        const schedule = await db.get("SELECT * FROM doctor_schedules WHERE id = ?", [req.params.id]);
        if (!schedule) throw new ApiError(404, "NOT_FOUND", "Schedule was not found.");
        const doctorId = req.body.doctorId ?? schedule.doctor_id;
        const weekday = req.body.weekday ?? schedule.weekday;
        const startTime = req.body.startTime ?? schedule.start_time;
        const endTime = req.body.endTime ?? schedule.end_time;
        const effectiveFrom = req.body.effectiveFrom ?? schedule.effective_from;
        const effectiveTo = req.body.effectiveTo ?? schedule.effective_to;
        if (!Number.isInteger(Number(weekday)) || Number(weekday) < 0 || Number(weekday) > 6 ||
            !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
            startTime >= endTime) throw new ApiError(400, "VALIDATION_ERROR", "Invalid weekday or schedule times.");
        if ((effectiveFrom !== null && !validCalendarDate(effectiveFrom)) ||
            (effectiveTo !== null && !validCalendarDate(effectiveTo)) ||
            (effectiveFrom && effectiveTo && effectiveFrom > effectiveTo)) {
            throw new ApiError(400, "VALIDATION_ERROR", "Invalid schedule effective date range.");
        }
        if (!(await db.get("SELECT id FROM users WHERE id = ? AND role = 'doctor'", [doctorId]))) {
            throw new ApiError(400, "VALIDATION_ERROR", "doctorId must refer to a doctor.");
        }
        await db.run(
            `UPDATE doctor_schedules SET doctor_id = ?, weekday = ?, start_time = ?, end_time = ?,
             effective_from = ?, effective_to = ? WHERE id = ?`,
            [doctorId, Number(weekday), startTime, endTime, effectiveFrom, effectiveTo, schedule.id]
        );
        await addAudit(db, req.user.id, "doctor.schedule_updated", "schedule", schedule.id);
        res.json({ data: { id: schedule.id, doctorId, weekday: Number(weekday), startTime, endTime } });
    });

    app.delete("/api/v1/admin/schedules/:id", authenticate, allow("admin"), async (req, res) => {
        const result = await db.run("DELETE FROM doctor_schedules WHERE id = ?", [req.params.id]);
        if (!result.changes) throw new ApiError(404, "NOT_FOUND", "Schedule was not found.");
        await addAudit(db, req.user.id, "doctor.schedule_deleted", "schedule", req.params.id);
        res.status(204).end();
    });

    // Appointments management
    app.get("/api/v1/appointments", authenticate, async (req, res) => {
        let where;
        let args;
        if (req.user.role === "patient") {
            const patient = await requirePatient(db, req.user.id);
            where = "WHERE a.patient_id = ?";
            args = [patient.id];
        } else if (req.user.role === "doctor") {
            where = "WHERE a.doctor_id = ?";
            args = [req.user.id];
        } else if (req.user.role === "receptionist" || req.user.role === "admin") {
            where = "WHERE 1 = 1";
            args = [];
        } else {
            throw new ApiError(403, "FORBIDDEN", "You cannot view appointments.");
        }
        if (req.query.status) {
            if (!APPOINTMENT_STATUSES.includes(req.query.status)) throw new ApiError(400, "VALIDATION_ERROR", "Unknown appointment status.");
            where += " AND a.status = ?";
            args.push(req.query.status);
        }
        if (req.query.from) {
            where += " AND a.starts_at >= ?";
            args.push(isoDateTime(req.query.from, "from"));
        }
        if (req.query.to) {
            where += " AND a.starts_at < ?";
            args.push(isoDateTime(req.query.to, "to"));
        }
        const { limit, offset } = pagination(req.query);
        const sortFields = { startsAt: "a.starts_at", status: "a.status", createdAt: "a.created_at" };
        const sortField = req.query.sortBy === undefined ? "a.starts_at" : sortFields[req.query.sortBy];
        if (!sortField) throw new ApiError(400, "VALIDATION_ERROR", "sortBy must be startsAt, status, or createdAt.");
        const direction = String(req.query.order || "asc").toLowerCase();
        if (!["asc", "desc"].includes(direction)) throw new ApiError(400, "VALIDATION_ERROR", "order must be asc or desc.");
        const countRow = await db.get(
            `SELECT COUNT(*) AS count FROM appointments a
             JOIN patients p ON p.id = a.patient_id JOIN users u ON u.id = p.user_id
             JOIN users d ON d.id = a.doctor_id JOIN services s ON s.id = a.service_id ${where}`,
            args
        );
        const total = Number(countRow.count);
        const data = await appointmentList(db, where, args, `${sortField} ${direction.toUpperCase()}`, limit, offset);
        if (req.user.role === "receptionist" || req.user.role === "admin") {
            await addAudit(db, req.user.id, "appointment.list_accessed", "appointment");
        }
        res.json({ data, pagination: { limit, offset, total } });
    });

    app.post("/api/v1/appointments", authenticate, allow("patient", "receptionist"), async (req, res) => {
        let patientId;
        if (req.user.role === "patient") {
            patientId = (await requirePatient(db, req.user.id)).id;
        } else {
            patientId = requireValue(req.body.patientId, "Patient");
        }
        if (!(await db.get("SELECT id FROM patients WHERE id = ?", [patientId]))) {
            throw new ApiError(404, "PATIENT_NOT_FOUND", "Patient was not found.");
        }
        const doctorId = requireValue(req.body.doctorId, "Doctor");
        const serviceId = requireValue(req.body.serviceId, "Service");
        const startsAt = isoDateTime(req.body.startsAt, "startsAt");
        if (req.body.reason !== undefined && req.body.reason !== null && typeof req.body.reason !== "string") {
            throw new ApiError(400, "VALIDATION_ERROR", "reason must be text.");
        }
        const status = req.user.role === "patient" ? "requested" : "confirmed";
        const id = randomUUID();
        await db.withTransaction(async (tx) => {
            const endsAt = await validateAppointmentSlot(tx, { doctorId, serviceId, startsAt, patientId });
            await tx.run(
                `INSERT INTO appointments (id, patient_id, doctor_id, service_id, starts_at, ends_at, status, reason, created_by, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [id, patientId, doctorId, serviceId, startsAt, endsAt, status,
                 typeof req.body.reason === "string" ? req.body.reason.trim().slice(0, 500) : null, req.user.id,
                 clock().toISOString(), clock().toISOString()]
            );
        });
        await addAudit(db, req.user.id, "appointment.created", "appointment", id);
        const created = await appointmentList(db, "WHERE a.id = ?", [id]);
        res.status(201).json({ data: created[0] });
    });

    app.patch("/api/v1/appointments/:id", authenticate, async (req, res) => {
        const appointment = await db.get("SELECT * FROM appointments WHERE id = ?", [req.params.id]);
        if (!appointment) throw new ApiError(404, "NOT_FOUND", "Appointment was not found.");
        const patientProfile = req.user.role === "patient" ? await getPatientByUser(db, req.user.id) : null;
        const isPatientOwner = req.user.role === "patient" && patientProfile?.id === appointment.patient_id;
        const isDoctorOwner = req.user.role === "doctor" && appointment.doctor_id === req.user.id;
        const isReception = req.user.role === "receptionist";
        if (!isPatientOwner && !isDoctorOwner && !isReception) throw new ApiError(403, "FORBIDDEN", "You cannot change this appointment.");
        const status = req.body.status;
        const hasReschedule = req.body.startsAt !== undefined || req.body.doctorId !== undefined || req.body.serviceId !== undefined;
        if (status !== undefined && hasReschedule) {
            throw new ApiError(400, "VALIDATION_ERROR", "Update appointment status or reschedule it in separate requests.");
        }
        if (status !== undefined) {
            const allowed = isDoctorOwner ? ["confirmed", "checked_in", "completed", "cancelled"] :
                isReception ? ["confirmed", "checked_in", "cancelled"] :
                ["cancelled"];
            if (!allowed.includes(status)) throw new ApiError(403, "INVALID_STATUS_CHANGE", "You cannot set this appointment status.");
            const transitions = {
                requested: ["confirmed", "cancelled"],
                confirmed: ["checked_in", "cancelled"],
                checked_in: ["completed", "cancelled"],
                completed: [],
                cancelled: []
            };
            if (status === "checked_in" && isPatientOwner) throw new ApiError(403, "FORBIDDEN", "Patients cannot check in appointments.");
            if (status === "completed" && !isDoctorOwner) throw new ApiError(403, "FORBIDDEN", "Only the assigned doctor can complete a visit.");
            if (isReception && status === "completed") throw new ApiError(403, "FORBIDDEN", "Receptionists cannot complete visits.");
            if (status === "completed" && new Date(appointment.starts_at) > clock()) {
                throw new ApiError(409, "INVALID_STATUS_CHANGE", "A future appointment cannot be completed.");
            }
            await db.withTransaction(async (tx) => {
                const current = await tx.get("SELECT status FROM appointments WHERE id = ?", [appointment.id]);
                const isPatientCancellation = isPatientOwner && status === "cancelled" &&
                    ["requested", "confirmed"].includes(current?.status);
                if (!current || (!isPatientCancellation && !transitions[current.status].includes(status))) {
                    throw new ApiError(409, "INVALID_STATUS_CHANGE", "This appointment status transition is not allowed.");
                }
                const result = await tx.run(
                    `UPDATE appointments SET status = ?, updated_at = ?
                     WHERE id = ? AND status = ?`,
                    [status, clock().toISOString(), appointment.id, current.status]
                );
                if (result.changes !== 1) throw new ApiError(409, "INVALID_STATUS_CHANGE", "Appointment changed before this update could be applied.");
            });
        }
        let updated = await db.get("SELECT * FROM appointments WHERE id = ?", [appointment.id]);
        if (hasReschedule) {
            if (!isPatientOwner && !isReception) throw new ApiError(403, "FORBIDDEN", "You cannot reschedule this appointment.");
            if (!["requested", "confirmed"].includes(updated.status)) throw new ApiError(409, "INVALID_STATUS_CHANGE", "This appointment can no longer be rescheduled.");
            const startsAt = isoDateTime(req.body.startsAt ?? updated.starts_at, "startsAt");
            const doctorId = req.body.doctorId ?? updated.doctor_id;
            const serviceId = req.body.serviceId ?? updated.service_id;
            await db.withTransaction(async (tx) => {
                const current = await tx.get("SELECT * FROM appointments WHERE id = ?", [updated.id]);
                if (!current || !["requested", "confirmed"].includes(current.status)) {
                    throw new ApiError(409, "INVALID_STATUS_CHANGE", "This appointment can no longer be rescheduled.");
                }
                const endsAt = await validateAppointmentSlot(tx, {
                    doctorId, serviceId, startsAt, patientId: current.patient_id, excludeId: updated.id
                });
                await tx.run(
                    `UPDATE appointments SET doctor_id = ?, service_id = ?, starts_at = ?, ends_at = ?,
                     status = ?, updated_at = ? WHERE id = ? AND status = ?`,
                    [doctorId, serviceId, startsAt, endsAt, isPatientOwner ? "requested" : current.status,
                     clock().toISOString(), updated.id, current.status]
                );
            });
        } else if (status === undefined) {
            throw new ApiError(400, "VALIDATION_ERROR", "Provide an appointment status or reschedule fields.");
        }
        await addAudit(db, req.user.id, "appointment.updated", "appointment", appointment.id);
        const refreshed = await appointmentList(db, "WHERE a.id = ?", [appointment.id]);
        res.json({ data: refreshed[0] });
    });

    // Clinical Records & Visits (Doctors only)
    app.post("/api/v1/appointments/:id/visits", authenticate, allow("doctor"), async (req, res) => {
        const appointment = await db.get("SELECT * FROM appointments WHERE id = ? AND doctor_id = ?", [req.params.id, req.user.id]);
        if (!appointment) throw new ApiError(404, "NOT_FOUND", "Assigned appointment was not found.");
        if (!["checked_in", "completed"].includes(appointment.status)) throw new ApiError(409, "VISIT_NOT_READY", "Check in the appointment before creating a visit.");
        const existing = await db.get("SELECT id FROM visits WHERE appointment_id = ?", [appointment.id]);
        if (existing) throw new ApiError(409, "VISIT_EXISTS", "A visit already exists for this appointment.");
        if (req.body.summary !== undefined && req.body.summary !== null &&
            (typeof req.body.summary !== "string" || req.body.summary.length > 2000)) {
            throw new ApiError(400, "VALIDATION_ERROR", "summary must be at most 2000 characters.");
        }
        const id = randomUUID();
        const summary = typeof req.body.summary === "string" ? req.body.summary.trim() || null : null;
        await db.run(
            "INSERT INTO visits (id, appointment_id, doctor_id, summary, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
            [id, appointment.id, req.user.id, summary, clock().toISOString(), clock().toISOString()]
        );
        await addAudit(db, req.user.id, "clinical.visit_created", "visit", id);
        res.status(201).json({ data: { id, appointmentId: appointment.id, summary } });
    });

    app.post("/api/v1/visits/:visitId/notes", authenticate, allow("doctor"), async (req, res) => {
        const visit = await db.get("SELECT id FROM visits WHERE id = ? AND doctor_id = ?", [req.params.visitId, req.user.id]);
        if (!visit) throw new ApiError(404, "NOT_FOUND", "Visit was not found.");
        const diagnosis = requireValue(req.body.diagnosis, "Diagnosis");
        const body = requireValue(req.body.body, "Clinical note");
        if (diagnosis.length > 2000 || body.length > 10000) {
            throw new ApiError(400, "VALIDATION_ERROR", "Diagnosis and clinical note exceed their maximum lengths.");
        }
        const id = randomUUID();
        await db.run(
            "INSERT INTO clinical_notes (id, visit_id, doctor_id, diagnosis, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [id, visit.id, req.user.id, diagnosis, body, clock().toISOString(), clock().toISOString()]
        );
        await addAudit(db, req.user.id, "clinical.note_created", "clinical_note", id);
        res.status(201).json({ data: { id, visitId: visit.id, diagnosis, body } });
    });

    app.post("/api/v1/visits/:visitId/prescriptions", authenticate, allow("doctor"), async (req, res) => {
        const visit = await db.get("SELECT id FROM visits WHERE id = ? AND doctor_id = ?", [req.params.visitId, req.user.id]);
        if (!visit) throw new ApiError(404, "NOT_FOUND", "Visit was not found.");
        const medication = requireValue(req.body.medication, "Medication");
        const instructions = requireValue(req.body.instructions, "Instructions");
        if (medication.length > 500 || instructions.length > 2000) {
            throw new ApiError(400, "VALIDATION_ERROR", "Medication or instructions exceed their maximum lengths.");
        }
        const id = randomUUID();
        await db.run(
            "INSERT INTO prescriptions (id, visit_id, doctor_id, medication, instructions, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            [id, visit.id, req.user.id, medication, instructions, clock().toISOString()]
        );
        await addAudit(db, req.user.id, "clinical.prescription_created", "prescription", id);
        res.status(201).json({ data: { id, visitId: visit.id, medication, instructions } });
    });

    app.patch("/api/v1/visits/:visitId", authenticate, allow("doctor"), async (req, res) => {
        const visit = await db.get("SELECT id FROM visits WHERE id = ? AND doctor_id = ?", [req.params.visitId, req.user.id]);
        if (!visit) throw new ApiError(404, "NOT_FOUND", "Visit was not found.");
        if (typeof req.body.summary !== "string" || !req.body.summary.trim() || req.body.summary.length > 2000) {
            throw new ApiError(400, "VALIDATION_ERROR", "summary must be between 1 and 2000 characters.");
        }
        await db.run(
            "UPDATE visits SET summary = ?, updated_at = ? WHERE id = ?",
            [req.body.summary.trim(), clock().toISOString(), visit.id]
        );
        await addAudit(db, req.user.id, "clinical.visit_updated", "visit", visit.id);
        res.json({ data: { id: visit.id, summary: req.body.summary.trim() } });
    });

    app.patch("/api/v1/clinical-notes/:noteId", authenticate, allow("doctor"), async (req, res) => {
        const note = await db.get("SELECT id FROM clinical_notes WHERE id = ? AND doctor_id = ?", [req.params.noteId, req.user.id]);
        if (!note) throw new ApiError(404, "NOT_FOUND", "Clinical note was not found.");
        const diagnosis = requireValue(req.body.diagnosis, "Diagnosis");
        const body = requireValue(req.body.body, "Clinical note");
        if (diagnosis.length > 2000 || body.length > 10000) {
            throw new ApiError(400, "VALIDATION_ERROR", "Diagnosis and clinical note exceed their maximum lengths.");
        }
        await db.run(
            "UPDATE clinical_notes SET diagnosis = ?, body = ?, updated_at = ? WHERE id = ?",
            [diagnosis, body, clock().toISOString(), note.id]
        );
        await addAudit(db, req.user.id, "clinical.note_updated", "clinical_note", note.id);
        res.json({ data: { id: note.id, diagnosis, body } });
    });

    app.patch("/api/v1/prescriptions/:prescriptionId", authenticate, allow("doctor"), async (req, res) => {
        const prescription = await db.get("SELECT id FROM prescriptions WHERE id = ? AND doctor_id = ?", [req.params.prescriptionId, req.user.id]);
        if (!prescription) throw new ApiError(404, "NOT_FOUND", "Prescription was not found.");
        const medication = requireValue(req.body.medication, "Medication");
        const instructions = requireValue(req.body.instructions, "Instructions");
        if (medication.length > 500 || instructions.length > 2000) {
            throw new ApiError(400, "VALIDATION_ERROR", "Medication or instructions exceed their maximum lengths.");
        }
        await db.run(
            "UPDATE prescriptions SET medication = ?, instructions = ? WHERE id = ?",
            [medication, instructions, prescription.id]
        );
        await addAudit(db, req.user.id, "clinical.prescription_updated", "prescription", prescription.id);
        res.json({ data: { id: prescription.id, medication, instructions } });
    });

    app.get("/api/v1/doctor/patients/:patientId/records", authenticate, allow("doctor"), async (req, res) => {
        const assigned = await db.get(
            `SELECT 1 FROM appointments
             WHERE patient_id = ? AND doctor_id = ? AND
                 (status != 'cancelled' OR EXISTS (
                     SELECT 1 FROM visits WHERE visits.appointment_id = appointments.id
                 )) LIMIT 1`,
            [req.params.patientId, req.user.id]
        );
        if (!assigned) throw new ApiError(404, "NOT_FOUND", "Assigned patient was not found.");
        const visits = await db.all(
            `SELECT v.id, v.appointment_id AS appointmentId, v.summary, v.created_at AS createdAt
             FROM visits v JOIN appointments a ON a.id = v.appointment_id
             WHERE a.patient_id = ? AND a.doctor_id = ? ORDER BY v.created_at DESC`,
            [req.params.patientId, req.user.id]
        );
        const data = [];
        for (const visit of visits) {
            const notes = await db.all("SELECT id, diagnosis, body, created_at AS createdAt FROM clinical_notes WHERE visit_id = ? ORDER BY created_at", [visit.id]);
            const prescriptions = await db.all("SELECT id, medication, instructions, created_at AS createdAt FROM prescriptions WHERE visit_id = ? ORDER BY created_at", [visit.id]);
            data.push({ ...visit, notes, prescriptions });
        }
        await addAudit(db, req.user.id, "clinical.assigned_records_accessed", "patient", req.params.patientId);
        res.json({ data });
    });

    app.get("/api/v1/patients/me/records", authenticate, allow("patient"), async (req, res) => {
        const patient = await requirePatient(db, req.user.id);
        const visits = await db.all(
            `SELECT v.id, v.appointment_id AS appointmentId, v.summary, v.created_at AS createdAt
             FROM visits v JOIN appointments a ON a.id = v.appointment_id WHERE a.patient_id = ?
             ORDER BY v.created_at DESC`,
            [patient.id]
        );
        const data = [];
        for (const visit of visits) {
            const notes = await db.all("SELECT id, diagnosis, body, created_at AS createdAt FROM clinical_notes WHERE visit_id = ? ORDER BY created_at", [visit.id]);
            const prescriptions = await db.all("SELECT id, medication, instructions, created_at AS createdAt FROM prescriptions WHERE visit_id = ? ORDER BY created_at", [visit.id]);
            data.push({ ...visit, notes, prescriptions });
        }
        await addAudit(db, req.user.id, "clinical.patient_records_accessed", "patient", patient.id);
        res.json({ data });
    });

    app.use((req, res, next) => {
        if (!req.path.startsWith("/api/")) return next();
        next(new ApiError(404, "NOT_FOUND", "Endpoint was not found."));
    });

    app.use((error, req, res, next) => {
        if (res.headersSent) return next(error);
        if (error instanceof SyntaxError && error.status === 400) {
            return res.status(400).json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } });
        }
        if (isDatabaseConstraint(error)) {
            return res.status(409).json({ error: { code: "CONFLICT", message: "The requested change conflicts with existing data." } });
        }
        const dbErrorCodes = new Set(["ECONNREFUSED", "PROTOCOL_CONNECTION_LOST", "ER_ACCESS_DENIED_ERROR", "ER_BAD_DB_ERROR", "ETIMEDOUT"]);
        const isDbUnavailable = dbErrorCodes.has(error.code) ||
            (Array.isArray(error.errors) && error.errors.some((e) => dbErrorCodes.has(e?.code)));
        if (isDbUnavailable) {
            console.error("Database connection error:", error.message || error.code);
            return res.status(503).json({
                error: {
                    code: "DATABASE_UNAVAILABLE",
                    message: "Cannot connect to the MySQL database. Please ensure XAMPP MySQL is started."
                }
            });
        }
        const status = error.status || 500;
        if (status >= 500) console.error("API error:", error);
        res.status(status).json({
            error: {
                code: error.code || "INTERNAL_ERROR",
                message: status >= 500 ? "An unexpected error occurred." : error.message,
                ...(error.details ? { details: error.details } : {})
            }
        });
    });

    return app;
}

function readCookie(header, name) {
    if (!header) return null;
    for (const part of header.split(";")) {
        const separator = part.indexOf("=");
        if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
        try {
            return decodeURIComponent(part.slice(separator + 1).trim());
        } catch {
            return null;
        }
    }
    return null;
}

module.exports = { createApp, ApiError };
