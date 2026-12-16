const { hashPassword, randomUUID } = require("./security");

async function seedStarterClinicData(db) {
    const now = new Date().toISOString();

    // 1. Ensure starter departments exist
    const [deptCount] = await db.query("SELECT COUNT(*) AS count FROM departments");
    if (Number(deptCount.count) === 0) {
        const departments = [
            { id: randomUUID(), name: "General Medicine", desc: "Primary healthcare, routine consultations, and preventative medicine." },
            { id: randomUUID(), name: "Cardiology", desc: "Cardiac evaluations, ECG, heart health diagnostics and treatment." },
            { id: randomUUID(), name: "Pediatrics", desc: "Comprehensive infant, child, and adolescent healthcare." },
            { id: randomUUID(), name: "Orthopedics", desc: "Musculoskeletal injuries, joints, and spine care." }
        ];
        for (const dept of departments) {
            await db.run(
                "INSERT INTO departments (id, name, description, active, created_at) VALUES (?, ?, ?, 1, ?)",
                [dept.id, dept.name, dept.desc, now]
            );
        }
    }

    // 2. Ensure starter services exist
    const [svcCount] = await db.query("SELECT COUNT(*) AS count FROM services WHERE active = 1");
    if (Number(svcCount.count) === 0) {
        const depts = await db.all("SELECT id, name FROM departments WHERE active = 1");
        const findDept = (name) => depts.find((d) => d.name.toLowerCase().includes(name.toLowerCase()))?.id || depts[0]?.id;

        if (depts.length > 0) {
            const starterServices = [
                { deptId: findDept("General"), name: "General Consultation", duration: 30, desc: "Standard general practitioner checkup." },
                { deptId: findDept("General"), name: "Comprehensive Health Exam", duration: 60, desc: "Detailed full-body physical examination." },
                { deptId: findDept("Cardiology"), name: "Cardiology Consultation", duration: 45, desc: "Specialist consultation for cardiovascular symptoms." },
                { deptId: findDept("Pediatrics"), name: "Pediatric Checkup", duration: 30, desc: "Infant and child health assessment." },
                { deptId: findDept("Orthopedics"), name: "Orthopedic Consultation", duration: 45, desc: "Bone, joint, and spine evaluation." }
            ];
            for (const s of starterServices) {
                await db.run(
                    "INSERT INTO services (id, department_id, name, description, duration_minutes, active) VALUES (?, ?, ?, ?, ?, 1)",
                    [randomUUID(), s.deptId, s.name, s.desc, s.duration]
                );
            }
        }
    }

    // 3. Ensure active doctors exist so online appointment booking works out of the box
    const [docCount] = await db.query("SELECT COUNT(*) AS count FROM users WHERE role = 'doctor' AND active = 1");
    if (Number(docCount.count) === 0) {
        const starterDoctors = [
            { email: "dr.abebe@amran.com", fullName: "Dr. Abebe Bekele (General Medicine)" },
            { email: "dr.hanna@amran.com", fullName: "Dr. Hanna Tesfaye (Cardiology)" },
            { email: "dr.dawit@amran.com", fullName: "Dr. Dawit Solomon (Pediatrics)" }
        ];
        for (const doc of starterDoctors) {
            const existing = await db.get("SELECT id FROM users WHERE email = ?", [doc.email]);
            if (!existing) {
                const passwordHash = await hashPassword(randomUUID());
                await db.run(
                    `INSERT INTO users (id, email, full_name, password_hash, role, active, created_at, updated_at)
                     VALUES (?, ?, ?, ?, 'doctor', 1, ?, ?)`,
                    [randomUUID(), doc.email, doc.fullName, passwordHash, now, now]
                );
            }
        }
    }

    // 4. Ensure every active doctor has at least a baseline weekly working schedule (08:00 - 20:00 UTC)
    const activeDoctors = await db.all("SELECT id FROM users WHERE role = 'doctor' AND active = 1");
    for (const doc of activeDoctors) {
        const [schedCount] = await db.query("SELECT COUNT(*) AS count FROM doctor_schedules WHERE doctor_id = ?", [doc.id]);
        if (Number(schedCount.count) === 0) {
            for (let weekday = 0; weekday <= 6; weekday += 1) {
                await db.run(
                    `INSERT INTO doctor_schedules (id, doctor_id, weekday, start_time, end_time, effective_from, effective_to)
                     VALUES (?, ?, ?, '08:00', '20:00', NULL, NULL)`,
                    [randomUUID(), doc.id, weekday]
                );
            }
        }
    }
}

module.exports = { seedStarterClinicData };
