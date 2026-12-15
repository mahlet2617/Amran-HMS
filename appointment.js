document.addEventListener("DOMContentLoaded", async () => {
    const authStatus = document.getElementById("authStatus");
    const bookingFields = document.getElementById("bookingFields");
    const form = document.getElementById("appointmentForm");
    const serviceSelect = document.getElementById("service");
    const doctorSelect = document.getElementById("doctor");
    const startsAtInput = document.getElementById("startsAt");
    const availability = document.getElementById("availability");
    const message = document.getElementById("bookingMessage");

    async function api(path, options = {}) {
        const response = await fetch(path, {
            ...options,
            credentials: "same-origin",
            headers: {
                Accept: "application/json",
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers
            }
        });
        const text = await response.text();
        let result = {};
        try {
            result = text ? JSON.parse(text) : {};
        } catch {
            result = {};
        }
        if (!response.ok) throw new Error(result.error?.message || "The request could not be completed.");
        return result.data;
    }

    function setOptions(select, items, label) {
        select.replaceChildren(new Option(`Select ${label}...`, ""));
        for (const item of items) {
            const text = item.durationMinutes
                ? `${item.name} (${item.durationMinutes} min)`
                : (item.name || item.fullName);
            const option = new Option(text, item.id);
            select.add(option);
        }
    }

    function setBanner(el, text, type = "info") {
        if (!el) return;
        el.className = `booking-banner ${type}`;
        el.textContent = text;
    }

    // Set minimum selectable UTC datetime to 5 minutes from now
    if (startsAtInput) {
        const soon = new Date(Date.now() + 5 * 60_000);
        startsAtInput.min = soon.toISOString().slice(0, 16);
    }

    try {
        const { user } = await api("/api/v1/auth/me");
        if (user.role !== "patient") {
            setBanner(authStatus, "Appointment requests are available to patient accounts. ", "warn");
            const dashLink = document.createElement("a");
            dashLink.href = "admin-dashboard.html";
            dashLink.textContent = "Go to Staff Dashboard";
            authStatus.append(dashLink);
            return;
        }
        const [services, doctors] = await Promise.all([
            api("/api/v1/services"),
            api("/api/v1/doctors")
        ]);
        if (!services.length || !doctors.length) {
            setBanner(authStatus, "Online booking is not configured yet. Please contact the clinic.", "warn");
            return;
        }
        setOptions(serviceSelect, services, "service");
        setOptions(doctorSelect, doctors, "doctor");
        setBanner(authStatus, `Booking appointment for ${user.fullName} (${user.email})`, "success");
        bookingFields.hidden = false;
    } catch (error) {
        setBanner(authStatus, `${error.message} `, "warn");
        const loginLink = document.createElement("a");
        loginLink.href = "login.html";
        loginLink.textContent = "Sign in as a Patient";
        authStatus.append(loginLink, " to request an appointment.");
        return;
    }

    async function showAvailability() {
        availability.textContent = "";
        availability.className = "";
        const doctorId = doctorSelect.value;
        const date = startsAtInput.value.slice(0, 10);
        if (!doctorId || !date) return;
        try {
            const schedules = await api(`/api/v1/doctors/${encodeURIComponent(doctorId)}/availability?date=${encodeURIComponent(date)}`);
            if (schedules.length) {
                setBanner(
                    availability,
                    `Available Doctor Hours (UTC): ${schedules.map((s) => `${s.startTime} - ${s.endTime}`).join(", ")}`,
                    "info"
                );
            } else {
                setBanner(availability, "This doctor has no scheduled hours on the selected date (UTC). Please pick another date or doctor.", "warn");
            }
        } catch (error) {
            setBanner(availability, error.message, "error");
        }
    }

    doctorSelect.addEventListener("change", showAvailability);
    startsAtInput.addEventListener("change", showAvailability);

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const localValue = startsAtInput.value;
        if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(localValue)) {
            setBanner(message, "Enter a valid appointment date and time.", "error");
            return;
        }
        const button = form.querySelector("button[type='submit']");
        button.disabled = true;
        const originalText = button.textContent;
        button.textContent = "Submitting...";
        message.textContent = "";
        message.className = "";

        try {
            const data = await api("/api/v1/appointments", {
                method: "POST",
                body: JSON.stringify({
                    serviceId: serviceSelect.value,
                    doctorId: doctorSelect.value,
                    startsAt: new Date(`${localValue}:00Z`).toISOString(),
                    reason: document.getElementById("reason").value.trim()
                })
            });
            setBanner(message, `Appointment request confirmed! Status: ${data.status}. `, "success");
            const link = document.createElement("a");
            link.href = "patient-dashboard.html";
            link.textContent = "View in My Patient Portal →";
            message.appendChild(link);
            form.reset();
            availability.textContent = "";
            availability.className = "";
        } catch (error) {
            setBanner(message, error.message, "error");
        } finally {
            button.disabled = false;
            button.textContent = originalText;
        }
    });
});
