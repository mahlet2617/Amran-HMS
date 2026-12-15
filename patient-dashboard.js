document.addEventListener("DOMContentLoaded", async () => {
    const welcomeTitle = document.getElementById("patientWelcomeTitle");
    const welcomeSub = document.getElementById("patientWelcomeSubtitle");
    const logoutBtn = document.getElementById("patientLogoutBtn");
    const profileForm = document.getElementById("patientProfileForm");
    const profileFeedback = document.getElementById("profileFeedback");
    const apptBody = document.getElementById("patientAppointmentsBody");
    const apptFeedback = document.getElementById("apptFeedback");
    const recordsContainer = document.getElementById("patientRecordsContainer");
    const profDob = document.getElementById("profDob");
    const profAge = document.getElementById("profAge");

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
        return json.data;
    }

    function showFeedback(el, text, ok) {
        if (!el) return;
        el.textContent = text;
        el.className = `feedback-banner show ${ok ? "success" : "error"}`;
    }

    // Verify patient session
    let currentUser;
    try {
        const me = await api("/api/v1/auth/me");
        currentUser = me.user;
        if (currentUser.role !== "patient") {
            window.location.replace("admin-dashboard.html");
            return;
        }
    } catch {
        window.location.replace("login.html");
        return;
    }

    welcomeTitle.textContent = `Welcome, ${currentUser.fullName}`;
    welcomeSub.textContent = `Signed in as ${currentUser.email} • Patient Health Portal`;

    logoutBtn?.addEventListener("click", async () => {
        await fetch("/api/v1/auth/logout", { method: "POST", credentials: "same-origin" });
        window.location.assign("login.html");
    });

    // Tab switching
    const tabs = document.querySelectorAll(".dash-tab");
    const panels = document.querySelectorAll(".dash-panel");
    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            const target = tab.dataset.tab;
            tabs.forEach((t) => t.classList.toggle("active", t === tab));
            panels.forEach((p) => {
                p.hidden = p.id !== `tab-${target}`;
            });
        });
    });

    // Auto-calc age when DOB changes
    if (profDob) {
        profDob.max = new Date().toISOString().slice(0, 10);
        profDob.addEventListener("change", () => {
            if (!profDob.value || !profAge) return;
            const birth = new Date(`${profDob.value}T00:00:00Z`);
            if (Number.isNaN(birth.getTime())) return;
            const now = new Date();
            let age = now.getUTCFullYear() - birth.getUTCFullYear();
            const m = now.getUTCMonth() - birth.getUTCMonth();
            if (m < 0 || (m === 0 && now.getUTCDate() < birth.getUTCDate())) age -= 1;
            if (age >= 0 && age <= 150) profAge.value = String(age);
        });
    }

    function fillProfile(p) {
        document.getElementById("profFullName").value = p.fullName || "";
        document.getElementById("profEmail").value = p.email || "";
        document.getElementById("profPhone").value = p.phone || "";
        document.getElementById("profDob").value = p.dateOfBirth || "";
        document.getElementById("profAge").value = p.age ?? "";
        document.getElementById("profAddress").value = p.address || "";
        document.getElementById("profEmergency").value = p.emergencyContact || "";
        document.getElementById("kpiAge").textContent = p.age !== null && p.age !== undefined ? `${p.age} yrs` : "--";
    }

    async function loadProfile() {
        const profile = await api("/api/v1/patients/me");
        fillProfile(profile);
    }

    async function loadAppointments() {
        const list = await api("/api/v1/appointments?limit=50");
        const activeCount = list.filter((a) => ["requested", "confirmed", "checked_in"].includes(a.status)).length;
        const completedCount = list.filter((a) => a.status === "completed").length;
        document.getElementById("kpiUpcoming").textContent = String(activeCount);
        document.getElementById("kpiCompleted").textContent = String(completedCount);

        apptBody.replaceChildren();
        if (!list.length) {
            const tr = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = 6;
            td.className = "empty-state";
            td.textContent = "You have no appointments yet. Click '+ Request Appointment' to schedule a visit.";
            tr.appendChild(td);
            apptBody.appendChild(tr);
            return;
        }

        for (const appt of list) {
            const tr = document.createElement("tr");

            const tdTime = document.createElement("td");
            tdTime.textContent = new Date(appt.startsAt).toISOString().replace("T", " ").slice(0, 16);

            const tdService = document.createElement("td");
            tdService.textContent = appt.serviceName || "--";

            const tdDoc = document.createElement("td");
            tdDoc.textContent = appt.doctorName || "--";

            const tdStatus = document.createElement("td");
            const badge = document.createElement("span");
            badge.className = `badge badge-${appt.status}`;
            badge.textContent = appt.status.replace("_", " ");
            tdStatus.appendChild(badge);

            const tdReason = document.createElement("td");
            tdReason.textContent = appt.reason || "—";

            const tdAction = document.createElement("td");
            if (appt.status === "requested" || appt.status === "confirmed") {
                const cancelBtn = document.createElement("button");
                cancelBtn.type = "button";
                cancelBtn.className = "btn-sm btn-danger";
                cancelBtn.textContent = "Cancel";
                cancelBtn.addEventListener("click", async () => {
                    cancelBtn.disabled = true;
                    try {
                        await api(`/api/v1/appointments/${encodeURIComponent(appt.id)}`, {
                            method: "PATCH",
                            body: JSON.stringify({ status: "cancelled" })
                        });
                        showFeedback(apptFeedback, "Appointment cancelled successfully.", true);
                        await loadAppointments();
                    } catch (err) {
                        showFeedback(apptFeedback, err.message, false);
                        cancelBtn.disabled = false;
                    }
                });
                tdAction.appendChild(cancelBtn);
            } else {
                tdAction.textContent = "—";
            }

            tr.append(tdTime, tdService, tdDoc, tdStatus, tdReason, tdAction);
            apptBody.appendChild(tr);
        }
    }

    async function loadRecords() {
        const records = await api("/api/v1/patients/me/records");
        document.getElementById("kpiRecords").textContent = String(records.length);
        recordsContainer.replaceChildren();

        if (!records.length) {
            const empty = document.createElement("p");
            empty.className = "empty-state";
            empty.textContent = "No clinical visit notes or prescriptions have been recorded yet.";
            recordsContainer.appendChild(empty);
            return;
        }

        for (const visit of records) {
            const card = document.createElement("div");
            card.className = "record-card";

            const h3 = document.createElement("h3");
            h3.textContent = visit.summary || "Clinical Consultation Visit";
            card.appendChild(h3);

            const meta = document.createElement("div");
            meta.className = "record-meta";
            meta.textContent = `Recorded on ${new Date(visit.createdAt).toLocaleString()}`;
            card.appendChild(meta);

            for (const note of visit.notes || []) {
                const sub = document.createElement("div");
                sub.className = "record-subblock";
                const diag = document.createElement("strong");
                diag.textContent = `Diagnosis: ${note.diagnosis}`;
                const p = document.createElement("p");
                p.textContent = note.body;
                sub.append(diag, p);
                card.appendChild(sub);
            }

            for (const rx of visit.prescriptions || []) {
                const sub = document.createElement("div");
                sub.className = "record-subblock";
                const med = document.createElement("strong");
                med.textContent = `💊 Prescription: ${rx.medication}`;
                const instr = document.createElement("p");
                instr.textContent = `Instructions: ${rx.instructions}`;
                sub.append(med, instr);
                card.appendChild(sub);
            }

            recordsContainer.appendChild(card);
        }
    }

    profileForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const body = {
            phone: document.getElementById("profPhone").value.trim() || null,
            dateOfBirth: document.getElementById("profDob").value.trim() || null,
            address: document.getElementById("profAddress").value.trim() || null,
            emergencyContact: document.getElementById("profEmergency").value.trim() || null
        };
        const ageVal = document.getElementById("profAge").value.trim();
        body.age = ageVal === "" ? null : Number(ageVal);

        try {
            const updated = await api("/api/v1/patients/me", {
                method: "PATCH",
                body: JSON.stringify(body)
            });
            fillProfile(updated);
            showFeedback(profileFeedback, "Your profile has been saved.", true);
        } catch (err) {
            showFeedback(profileFeedback, err.message, false);
        }
    });

    await Promise.all([loadProfile(), loadAppointments(), loadRecords()]).catch((err) => {
        showFeedback(profileFeedback, err.message, false);
    });
});
