document.addEventListener("DOMContentLoaded", async () => {
    const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const staffWelcomeTitle = document.getElementById("staffWelcomeTitle");
    const staffWelcomeSub = document.getElementById("staffWelcomeSubtitle");
    const staffRoleBadge = document.getElementById("staffRoleBadge");
    const staffLogoutBtn = document.getElementById("staffLogoutBtn");
    const refreshDashBtn = document.getElementById("refreshDashBtn");

    const patientSearchInput = document.getElementById("patientSearchInput");
    const patientSearchBtn = document.getElementById("patientSearchBtn");
    const patientsTableBody = document.getElementById("patientsTableBody");
    const patientsFeedback = document.getElementById("patientsFeedback");

    const apptStatusFilter = document.getElementById("apptStatusFilter");
    const adminAppointmentsBody = document.getElementById("adminAppointmentsBody");
    const adminApptFeedback = document.getElementById("adminApptFeedback");

    const patientDetailModal = document.getElementById("patientDetailModal");
    const closePatientModal = document.getElementById("closePatientModal");

    let currentUser = null;
    let doctorsCache = [];
    let settingsCache = {};

    async function api(path, options = {}) {
        const res = await fetch(path, {
            ...options,
            credentials: "same-origin",
            headers: {
                Accept: "application/json",
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers
            }
        });
        const text = await res.text();
        let json = {};
        try {
            json = text ? JSON.parse(text) : {};
        } catch {
            json = {};
        }
        if (!res.ok) {
            throw new Error(json.error?.message || `Request failed (${res.status})`);
        }
        return json;
    }

    function showFeedback(el, text, ok) {
        if (!el) return;
        el.textContent = text;
        el.className = `feedback-banner show ${ok ? "success" : "error"}`;
    }

    // Verify authenticated staff/admin session
    try {
        const me = await api("/api/v1/auth/me");
        currentUser = me.data.user;
        if (currentUser.role === "patient") {
            window.location.replace("patient-dashboard.html");
            return;
        }
    } catch {
        window.location.replace("admin-login.html");
        return;
    }

    const isAdmin = currentUser.role === "admin";
    const isReceptionist = currentUser.role === "receptionist";
    const isDoctor = currentUser.role === "doctor";

    staffWelcomeTitle.textContent = `Welcome, ${currentUser.fullName}`;
    staffRoleBadge.textContent = isAdmin
        ? "👑 Hospital Administrator"
        : isDoctor
            ? "🩺 Attending Physician"
            : "📋 Medical Receptionist";
    staffWelcomeSub.textContent = isAdmin
        ? `Signed in as ${currentUser.email} • Full Patient Directory, Staff, Clinical & Audit Access`
        : isDoctor
            ? `Signed in as ${currentUser.email} • Assigned Schedule & Patient Appointments`
            : `Signed in as ${currentUser.email} • Reception Desk & Patient Booking`;

    // Configure role-based tabs & columns
    document.querySelectorAll(".admin-only").forEach((el) => {
        if (!isAdmin) el.hidden = true;
    });
    document.querySelectorAll(".admin-only-col").forEach((el) => {
        if (!isAdmin) el.hidden = true;
    });
    document.querySelectorAll(".reception-only").forEach((el) => {
        if (isReceptionist) el.hidden = false;
    });

    if (isDoctor) {
        // Doctors don't have access to /api/v1/admin/patients; default to Appointments tab
        document.querySelector('[data-tab="patients"]').hidden = true;
        document.getElementById("tab-patients").hidden = true;
        document.querySelector('[data-tab="appointments"]').classList.add("active");
        document.getElementById("tab-appointments").hidden = false;
        document.getElementById("adminKpiGrid").hidden = true;
    } else if (isReceptionist) {
        document.getElementById("patientsAccessNote").textContent =
            "Reception view displays basic contact details (Name, Email, Phone). Sensitive demographics remain restricted to Administrators.";
        document.getElementById("adminKpiGrid").hidden = true;
    }

    staffLogoutBtn?.addEventListener("click", async () => {
        await fetch("/api/v1/auth/logout", { method: "POST", credentials: "same-origin" });
        window.location.assign("admin-login.html");
    });

    // Tab switching
    const tabs = Array.from(document.querySelectorAll(".dash-tab"));
    const panels = Array.from(document.querySelectorAll(".dash-panel"));
    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const target = tab.dataset.tab;
            tabs.forEach((t) => t.classList.toggle("active", t === tab));
            panels.forEach((p) => {
                p.hidden = p.id !== `tab-${target}`;
            });
        });
    });

    closePatientModal?.addEventListener("click", () => {
        patientDetailModal.hidden = true;
    });
    patientDetailModal?.addEventListener("click", (e) => {
        if (e.target === patientDetailModal) patientDetailModal.hidden = true;
    });

    async function loadOverview() {
        if (!isAdmin) return;
        const res = await api("/api/v1/admin/overview");
        const d = res.data;
        document.getElementById("kpiPatients").textContent = String(d.patientsTotal ?? 0);
        document.getElementById("kpiStaff").textContent = String(d.staffTotal ?? 0);
        document.getElementById("kpiAppointments").textContent = String(d.appointmentsTotal ?? 0);
        document.getElementById("kpiDepts").textContent = String(d.departmentsActive ?? 0);
    }

    async function openPatientModal(patientId) {
        const res = await api(`/api/v1/admin/patients/${encodeURIComponent(patientId)}`);
        const p = res.data;
        document.getElementById("modalPatientName").textContent = `Patient Profile: ${p.fullName}`;

        const fields = [
            ["Full Name", p.fullName],
            ["Email", p.email],
            ["Phone Number", p.phone || "Not provided"],
            ["Age", p.age !== null && p.age !== undefined ? `${p.age} years` : "Not provided"],
            ["Date of Birth", p.dateOfBirth || "Not provided"],
            ["Address", p.address || "Not provided"],
            ["Emergency Contact", p.emergencyContact || "Not provided"],
            ["Account Status", p.active ? "Active" : "Inactive"],
            ["Registered At", p.createdAt ? new Date(p.createdAt).toLocaleString() : "--"]
        ];

        const grid = document.getElementById("modalPatientGrid");
        grid.replaceChildren();
        for (const [label, value] of fields) {
            const item = document.createElement("div");
            item.className = "detail-item";
            const s = document.createElement("span");
            s.textContent = label;
            const st = document.createElement("strong");
            st.textContent = value;
            item.append(s, st);
            grid.appendChild(item);
        }

        const apptsBody = document.getElementById("modalPatientAppts");
        apptsBody.replaceChildren();
        if (!p.appointments?.length) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = 4;
            td.className = "empty-state";
            td.textContent = "No appointments found for this patient.";
            tr.appendChild(td);
            apptsBody.appendChild(tr);
        } else {
            for (const a of p.appointments) {
                const tr = document.createElement("tr");
                const c1 = document.createElement("td");
                c1.textContent = new Date(a.startsAt).toISOString().replace("T", " ").slice(0, 16);
                const c2 = document.createElement("td");
                c2.textContent = a.serviceName;
                const c3 = document.createElement("td");
                c3.textContent = a.doctorName;
                const c4 = document.createElement("td");
                const b = document.createElement("span");
                b.className = `badge badge-${a.status}`;
                b.textContent = a.status;
                c4.appendChild(b);
                tr.append(c1, c2, c3, c4);
                apptsBody.appendChild(tr);
            }
        }
        patientDetailModal.hidden = false;
    }

    async function loadPatients(search = "") {
        if (isDoctor) return;
        const query = search ? `?search=${encodeURIComponent(search)}&limit=50` : "?limit=50";
        const res = await api(`/api/v1/admin/patients${query}`);
        const patients = res.data || [];

        patientsTableBody.replaceChildren();
        if (!patients.length) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = isAdmin ? 9 : 3;
            td.className = "empty-state";
            td.textContent = search ? `No patients matched "${search}".` : "No registered patients found yet.";
            tr.appendChild(td);
            patientsTableBody.appendChild(tr);
            return;
        }

        for (const p of patients) {
            const tr = document.createElement("tr");

            const tdName = document.createElement("td");
            const strong = document.createElement("strong");
            strong.textContent = p.fullName;
            tdName.appendChild(strong);

            const tdEmail = document.createElement("td");
            tdEmail.textContent = p.email;

            const tdPhone = document.createElement("td");
            tdPhone.textContent = p.phone || "—";

            tr.append(tdName, tdEmail, tdPhone);

            if (isAdmin) {
                const tdAge = document.createElement("td");
                tdAge.textContent = p.age !== null && p.age !== undefined ? String(p.age) : "—";

                const tdDob = document.createElement("td");
                tdDob.textContent = p.dateOfBirth || "—";

                const tdAddr = document.createElement("td");
                tdAddr.textContent = p.address || "—";

                const tdEmerg = document.createElement("td");
                tdEmerg.textContent = p.emergencyContact || "—";

                const tdStatus = document.createElement("td");
                const badge = document.createElement("span");
                badge.className = `badge ${p.active ? "badge-active" : "badge-inactive"}`;
                badge.textContent = p.active ? "Active" : "Inactive";
                tdStatus.appendChild(badge);

                const tdAct = document.createElement("td");
                tdAct.style.display = "flex";
                tdAct.style.gap = "6px";

                const viewBtn = document.createElement("button");
                viewBtn.type = "button";
                viewBtn.className = "btn-sm btn-info";
                viewBtn.textContent = "View";
                viewBtn.addEventListener("click", () => openPatientModal(p.id).catch((e) => showFeedback(patientsFeedback, e.message, false)));

                const toggleBtn = document.createElement("button");
                toggleBtn.type = "button";
                toggleBtn.className = `btn-sm ${p.active ? "btn-danger" : "btn-success"}`;
                toggleBtn.textContent = p.active ? "Deactivate" : "Activate";
                toggleBtn.addEventListener("click", async () => {
                    try {
                        await api(`/api/v1/admin/users/${encodeURIComponent(p.userId)}/activation`, {
                            method: "PATCH",
                            body: JSON.stringify({ active: !p.active })
                        });
                        showFeedback(patientsFeedback, `Account for ${p.fullName} is now ${!p.active ? "active" : "inactive"}.`, true);
                        await Promise.all([loadPatients(patientSearchInput.value.trim()), loadOverview(), loadUsers()]);
                    } catch (err) {
                        showFeedback(patientsFeedback, err.message, false);
                    }
                });

                tdAct.append(viewBtn, toggleBtn);
                tr.append(tdAge, tdDob, tdAddr, tdEmerg, tdStatus, tdAct);
            }

            patientsTableBody.appendChild(tr);
        }
    }

    async function loadAppointments() {
        const status = apptStatusFilter.value;
        const query = status ? `?status=${encodeURIComponent(status)}&limit=50` : "?limit=50";
        const res = await api(`/api/v1/appointments${query}`);
        const list = res.data || [];

        adminAppointmentsBody.replaceChildren();
        if (!list.length) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = 8;
            td.className = "empty-state";
            td.textContent = "No appointments found.";
            tr.appendChild(td);
            adminAppointmentsBody.appendChild(tr);
            return;
        }

        for (const a of list) {
            const tr = document.createElement("tr");

            const tdDate = document.createElement("td");
            tdDate.textContent = new Date(a.startsAt).toISOString().replace("T", " ").slice(0, 16);

            const tdPatient = document.createElement("td");
            tdPatient.textContent = a.patientName;

            const tdPhone = document.createElement("td");
            tdPhone.textContent = a.patientPhone || "—";

            const tdDoctor = document.createElement("td");
            tdDoctor.textContent = a.doctorName;

            const tdService = document.createElement("td");
            tdService.textContent = a.serviceName;

            const tdStatus = document.createElement("td");
            const badge = document.createElement("span");
            badge.className = `badge badge-${a.status}`;
            badge.textContent = a.status.replace("_", " ");
            tdStatus.appendChild(badge);

            const tdReason = document.createElement("td");
            tdReason.textContent = a.reason || "—";

            const tdActions = document.createElement("td");
            if (isReceptionist || isDoctor) {
                const nextStatus = a.status === "requested" ? "confirmed" : a.status === "confirmed" ? "checked_in" : (isDoctor && a.status === "checked_in" ? "completed" : null);
                if (nextStatus) {
                    const btn = document.createElement("button");
                    btn.type = "button";
                    btn.className = "btn-sm btn-info";
                    btn.textContent = nextStatus === "confirmed" ? "Confirm" : nextStatus === "checked_in" ? "Check In" : "Complete";
                    btn.addEventListener("click", async () => {
                        try {
                            await api(`/api/v1/appointments/${encodeURIComponent(a.id)}`, {
                                method: "PATCH",
                                body: JSON.stringify({ status: nextStatus })
                            });
                            showFeedback(adminApptFeedback, `Appointment updated to ${nextStatus}.`, true);
                            await loadAppointments();
                        } catch (err) {
                            showFeedback(adminApptFeedback, err.message, false);
                        }
                    });
                    tdActions.appendChild(btn);
                } else {
                    tdActions.textContent = "—";
                }
            } else {
                tdActions.textContent = "View Only (Admin)";
            }

            tr.append(tdDate, tdPatient, tdPhone, tdDoctor, tdService, tdStatus, tdReason, tdActions);
            adminAppointmentsBody.appendChild(tr);
        }
    }

    async function loadUsers() {
        if (!isAdmin) return;
        const role = document.getElementById("userRoleFilter").value;
        const query = role ? `?role=${encodeURIComponent(role)}&limit=50` : "?limit=50";
        const res = await api(`/api/v1/admin/users${query}`);
        const users = res.data || [];

        const tbody = document.getElementById("usersTableBody");
        const feedback = document.getElementById("usersFeedback");
        tbody.replaceChildren();

        for (const u of users) {
            const tr = document.createElement("tr");

            const tdName = document.createElement("td");
            tdName.textContent = u.fullName;

            const tdEmail = document.createElement("td");
            tdEmail.textContent = u.email;

            const tdRole = document.createElement("td");
            const rBadge = document.createElement("span");
            rBadge.className = "badge badge-role";
            rBadge.textContent = u.role;
            tdRole.appendChild(rBadge);

            const tdStatus = document.createElement("td");
            const sBadge = document.createElement("span");
            sBadge.className = `badge ${u.active ? "badge-active" : "badge-inactive"}`;
            sBadge.textContent = u.active ? "Active" : "Inactive";
            tdStatus.appendChild(sBadge);

            const tdCreated = document.createElement("td");
            tdCreated.textContent = u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "--";

            const tdAct = document.createElement("td");
            if (u.id === currentUser.id) {
                tdAct.textContent = "Current Admin (You)";
            } else {
                const toggleBtn = document.createElement("button");
                toggleBtn.type = "button";
                toggleBtn.className = `btn-sm ${u.active ? "btn-danger" : "btn-success"}`;
                toggleBtn.textContent = u.active ? "Deactivate" : "Activate";
                toggleBtn.addEventListener("click", async () => {
                    try {
                        await api(`/api/v1/admin/users/${encodeURIComponent(u.id)}/activation`, {
                            method: "PATCH",
                            body: JSON.stringify({ active: !u.active })
                        });
                        showFeedback(feedback, `User ${u.fullName} updated.`, true);
                        await Promise.all([loadUsers(), loadPatients(patientSearchInput.value.trim()), loadOverview()]);
                    } catch (err) {
                        showFeedback(feedback, err.message, false);
                    }
                });
                tdAct.appendChild(toggleBtn);
            }

            tr.append(tdName, tdEmail, tdRole, tdStatus, tdCreated, tdAct);
            tbody.appendChild(tr);
        }
    }

    async function loadClinicalSetup() {
        if (!isAdmin) return;
        const [deptsRes, servicesRes, doctorsRes, schedulesRes] = await Promise.all([
            api("/api/v1/admin/departments"),
            api("/api/v1/admin/services"),
            api("/api/v1/doctors"),
            api("/api/v1/admin/schedules")
        ]);

        const depts = deptsRes.data || [];
        const services = servicesRes.data || [];
        doctorsCache = doctorsRes.data || [];
        const schedules = schedulesRes.data || [];

        const deptBody = document.getElementById("deptsTableBody");
        const svcDept = document.getElementById("svcDept");
        deptBody.replaceChildren();
        svcDept.replaceChildren();
        for (const d of depts) {
            const opt = new Option(d.name, d.id);
            svcDept.add(opt);

            const tr = document.createElement("tr");
            const td1 = document.createElement("td");
            td1.textContent = d.name;
            const td2 = document.createElement("td");
            td2.textContent = d.description || "—";
            const td3 = document.createElement("td");
            const b = document.createElement("span");
            b.className = `badge ${d.active ? "badge-active" : "badge-inactive"}`;
            b.textContent = d.active ? "Active" : "Inactive";
            td3.appendChild(b);
            tr.append(td1, td2, td3);
            deptBody.appendChild(tr);
        }

        const svcBody = document.getElementById("servicesTableBody");
        svcBody.replaceChildren();
        for (const s of services) {
            const tr = document.createElement("tr");
            const td1 = document.createElement("td");
            td1.textContent = s.name;
            const td2 = document.createElement("td");
            td2.textContent = `${s.durationMinutes} min`;
            const td3 = document.createElement("td");
            const b = document.createElement("span");
            b.className = `badge ${s.active ? "badge-active" : "badge-inactive"}`;
            b.textContent = s.active ? "Active" : "Inactive";
            td3.appendChild(b);
            tr.append(td1, td2, td3);
            svcBody.appendChild(tr);
        }

        const schedDoctor = document.getElementById("schedDoctor");
        schedDoctor.replaceChildren();
        const docNameById = new Map();
        for (const doc of doctorsCache) {
            schedDoctor.add(new Option(doc.fullName, doc.id));
            docNameById.set(doc.id, doc.fullName);
        }
        if (!doctorsCache.length) {
            schedDoctor.add(new Option("Create a doctor account in Staff & Users first", ""));
        }

        const schedBody = document.getElementById("schedulesTableBody");
        schedBody.replaceChildren();
        if (!schedules.length) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = 5;
            td.className = "empty-state";
            td.textContent = "No doctor schedules configured yet.";
            tr.appendChild(td);
            schedBody.appendChild(tr);
        } else {
            for (const sch of schedules) {
                const tr = document.createElement("tr");
                const c1 = document.createElement("td");
                c1.textContent = docNameById.get(sch.doctorId) || sch.doctorId;
                const c2 = document.createElement("td");
                c2.textContent = weekdays[sch.weekday] || String(sch.weekday);
                const c3 = document.createElement("td");
                c3.textContent = sch.startTime;
                const c4 = document.createElement("td");
                c4.textContent = sch.endTime;
                const c5 = document.createElement("td");
                const delBtn = document.createElement("button");
                delBtn.type = "button";
                delBtn.className = "btn-sm btn-danger";
                delBtn.textContent = "Delete";
                delBtn.addEventListener("click", async () => {
                    try {
                        await api(`/api/v1/admin/schedules/${encodeURIComponent(sch.id)}`, { method: "DELETE" });
                        await loadClinicalSetup();
                    } catch (err) {
                        showFeedback(document.getElementById("schedFeedback"), err.message, false);
                    }
                });
                c5.appendChild(delBtn);
                tr.append(c1, c2, c3, c4, c5);
                schedBody.appendChild(tr);
            }
        }
    }

    async function loadSettingsAndAudit() {
        if (!isAdmin) return;
        const [settingsRes, auditRes] = await Promise.all([
            api("/api/v1/admin/settings"),
            api("/api/v1/admin/audit-events?limit=30")
        ]);

        settingsCache = settingsRes.data || {};
        const settingsBody = document.getElementById("settingsTableBody");
        settingsBody.replaceChildren();
        for (const [k, v] of Object.entries(settingsCache)) {
            const tr = document.createElement("tr");
            const td1 = document.createElement("td");
            td1.textContent = k;
            const td2 = document.createElement("td");
            td2.textContent = String(v);
            tr.append(td1, td2);
            settingsBody.appendChild(tr);
        }
        const selectedKey = document.getElementById("settingKey").value;
        document.getElementById("settingValue").value = settingsCache[selectedKey] || "";

        const auditBody = document.getElementById("auditTableBody");
        auditBody.replaceChildren();
        for (const ev of auditRes.data || []) {
            const tr = document.createElement("tr");
            const td1 = document.createElement("td");
            td1.textContent = new Date(ev.createdAt).toLocaleString();
            const td2 = document.createElement("td");
            td2.textContent = ev.eventType;
            const td3 = document.createElement("td");
            td3.textContent = ev.actorId || "System / Public";
            const td4 = document.createElement("td");
            td4.textContent = ev.targetType ? `${ev.targetType}${ev.targetId ? `: ${ev.targetId.slice(0, 8)}...` : ""}` : "—";
            tr.append(td1, td2, td3, td4);
            auditBody.appendChild(tr);
        }
    }

    // Event listeners
    patientSearchBtn?.addEventListener("click", () => loadPatients(patientSearchInput.value.trim()));
    patientSearchInput?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            loadPatients(patientSearchInput.value.trim());
        }
    });
    apptStatusFilter?.addEventListener("change", loadAppointments);
    document.getElementById("userRoleFilter")?.addEventListener("change", loadUsers);
    document.getElementById("settingKey")?.addEventListener("change", (e) => {
        document.getElementById("settingValue").value = settingsCache[e.target.value] || "";
    });

    document.getElementById("createStaffForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fb = document.getElementById("createStaffFeedback");
        try {
            await api("/api/v1/admin/staff", {
                method: "POST",
                body: JSON.stringify({
                    fullName: document.getElementById("staffName").value.trim(),
                    email: document.getElementById("staffEmail").value.trim(),
                    role: document.getElementById("staffRole").value,
                    password: document.getElementById("staffPassword").value
                })
            });
            e.target.reset();
            showFeedback(fb, "Staff account created successfully.", true);
            await Promise.all([loadUsers(), loadClinicalSetup(), loadOverview()]);
        } catch (err) {
            showFeedback(fb, err.message, false);
        }
    });

    document.getElementById("createDeptForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fb = document.getElementById("deptFeedback");
        try {
            await api("/api/v1/admin/departments", {
                method: "POST",
                body: JSON.stringify({
                    name: document.getElementById("deptName").value.trim(),
                    description: document.getElementById("deptDesc").value.trim() || undefined
                })
            });
            e.target.reset();
            showFeedback(fb, "Department created.", true);
            await Promise.all([loadClinicalSetup(), loadOverview()]);
        } catch (err) {
            showFeedback(fb, err.message, false);
        }
    });

    document.getElementById("createServiceForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fb = document.getElementById("svcFeedback");
        try {
            await api("/api/v1/admin/services", {
                method: "POST",
                body: JSON.stringify({
                    departmentId: document.getElementById("svcDept").value,
                    name: document.getElementById("svcName").value.trim(),
                    durationMinutes: Number(document.getElementById("svcDuration").value)
                })
            });
            e.target.reset();
            showFeedback(fb, "Service created.", true);
            await loadClinicalSetup();
        } catch (err) {
            showFeedback(fb, err.message, false);
        }
    });

    document.getElementById("createScheduleForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fb = document.getElementById("schedFeedback");
        try {
            await api("/api/v1/admin/schedules", {
                method: "POST",
                body: JSON.stringify({
                    doctorId: document.getElementById("schedDoctor").value,
                    weekday: Number(document.getElementById("schedWeekday").value),
                    startTime: document.getElementById("schedStart").value,
                    endTime: document.getElementById("schedEnd").value
                })
            });
            showFeedback(fb, "Doctor schedule added.", true);
            await loadClinicalSetup();
        } catch (err) {
            showFeedback(fb, err.message, false);
        }
    });

    document.getElementById("clinicSettingForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fb = document.getElementById("settingFeedback");
        const key = document.getElementById("settingKey").value;
        const value = document.getElementById("settingValue").value.trim();
        try {
            await api(`/api/v1/admin/settings/${encodeURIComponent(key)}`, {
                method: "PUT",
                body: JSON.stringify({ value })
            });
            showFeedback(fb, `Setting '${key}' updated.`, true);
            await loadSettingsAndAudit();
        } catch (err) {
            showFeedback(fb, err.message, false);
        }
    });

    document.getElementById("receptionRegisterForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fb = document.getElementById("recFeedback");
        const body = {
            fullName: document.getElementById("recFullName").value.trim(),
            email: document.getElementById("recEmail").value.trim(),
            phone: document.getElementById("recPhone").value.trim(),
            password: document.getElementById("recPassword").value
        };
        const dob = document.getElementById("recDob").value.trim();
        const age = document.getElementById("recAge").value.trim();
        const addr = document.getElementById("recAddress").value.trim();
        if (dob) body.dateOfBirth = dob;
        if (age !== "") body.age = Number(age);
        if (addr) body.address = addr;
        try {
            await api("/api/v1/reception/patients", { method: "POST", body: JSON.stringify(body) });
            e.target.reset();
            showFeedback(fb, "Patient registered successfully.", true);
            await loadPatients();
        } catch (err) {
            showFeedback(fb, err.message, false);
        }
    });

    async function refreshAll() {
        await Promise.all([
            loadOverview(),
            loadPatients(patientSearchInput?.value.trim() || ""),
            loadAppointments(),
            loadUsers(),
            loadClinicalSetup(),
            loadSettingsAndAudit()
        ]);
    }

    refreshDashBtn?.addEventListener("click", () => {
        refreshAll().catch((err) => showFeedback(patientsFeedback, err.message, false));
    });

    await refreshAll().catch((err) => showFeedback(patientsFeedback, err.message, false));
});
