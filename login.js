document.addEventListener("DOMContentLoaded", () => {
    const urlParams = new URLSearchParams(window.location.search);
    const bodyMode = document.body.dataset.portalMode; // "admin" or "patient"

    // Redirect legacy ?role=admin links cleanly to dedicated admin-login.html
    if (bodyMode === "patient" && urlParams.get("role") === "admin") {
        window.location.replace("admin-login.html");
        return;
    }

    const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
    const authPanels = Array.from(document.querySelectorAll(".auth-panel"));
    const loginForm = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const rememberCheckbox = document.getElementById("remember");
    const dobInput = document.getElementById("date-of-birth");
    const ageInput = document.getElementById("age");

    // Set max date for date of birth to today
    if (dobInput) {
        dobInput.max = new Date().toISOString().slice(0, 10);
        dobInput.addEventListener("change", () => {
            if (!dobInput.value || !ageInput) return;
            const birthDate = new Date(`${dobInput.value}T00:00:00Z`);
            if (Number.isNaN(birthDate.getTime())) return;
            const now = new Date();
            let calculated = now.getUTCFullYear() - birthDate.getUTCFullYear();
            const monthDiff = now.getUTCMonth() - birthDate.getUTCMonth();
            if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < birthDate.getUTCDate())) {
                calculated -= 1;
            }
            if (calculated >= 0 && calculated <= 150) {
                ageInput.value = String(calculated);
            }
        });
    }

    function activateTab(button) {
        if (!button) return;
        const selectedPanel = button.dataset.panel;
        tabButtons.forEach((tab) => {
            const active = tab === button;
            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", String(active));
            tab.tabIndex = active ? 0 : -1;
        });
        authPanels.forEach((panel) => {
            const active = panel.id === selectedPanel;
            panel.hidden = !active;
            panel.classList.toggle("active", active);
        });
    }

    tabButtons.forEach((button, index) => {
        button.addEventListener("click", () => activateTab(button));
        button.addEventListener("keydown", (event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            const direction = event.key === "ArrowRight" ? 1 : -1;
            const next = tabButtons[(index + direction + tabButtons.length) % tabButtons.length];
            next.focus();
            activateTab(next);
        });
    });

    // Support ?tab=signup URL parameter
    if (urlParams.get("tab") === "signup") {
        const signupTab = document.getElementById("signup-tab");
        if (signupTab) activateTab(signupTab);
    }

    // Wire up all password visibility toggles
    document.querySelectorAll(".password-toggle").forEach((toggle) => {
        const targetId = toggle.getAttribute("aria-controls");
        const input = targetId ? document.getElementById(targetId) : toggle.previousElementSibling;
        if (!input) return;
        toggle.addEventListener("click", () => {
            const visible = input.type === "password";
            input.type = visible ? "text" : "password";
            toggle.textContent = visible ? "🔒" : "👁";
            toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
        });
    });

    const rememberKey = bodyMode === "admin" ? "amran_admin_remembered_email" : "amran_remembered_email";
    if (loginForm && emailInput && rememberCheckbox) {
        const savedEmail = localStorage.getItem(rememberKey);
        if (savedEmail) {
            emailInput.value = savedEmail;
            rememberCheckbox.checked = true;
        }
    }

    // If user is already logged in, offer quick redirect or auto-redirect on matching portal
    fetch("/api/v1/auth/me", { credentials: "same-origin" })
        .then((res) => (res.ok ? res.json() : null))
        .then((payload) => {
            const user = payload?.data?.user;
            if (!user) return;
            if (bodyMode === "admin" && user.role !== "patient") {
                window.location.assign("admin-dashboard.html");
            } else if (bodyMode === "patient" && user.role === "patient") {
                window.location.assign("patient-dashboard.html");
            }
        })
        .catch(() => {});

    async function parseJsonSafe(response) {
        const text = await response.text();
        if (!text) return {};
        try {
            return JSON.parse(text);
        } catch {
            return { error: { message: `Server returned status ${response.status}.` } };
        }
    }

    function showStatus(el, text, isError = true) {
        if (!el) return;
        el.textContent = text;
        el.classList.toggle("error-text", isError);
        el.classList.toggle("success-text", !isError);
    }

    document.querySelectorAll("form[data-auth]").forEach((form) => {
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            const message = form.querySelector("[aria-live='polite']") ||
                form.parentElement.querySelector("[aria-live='polite']");
            const button = form.querySelector("button[type='submit']");
            const originalText = button.textContent;
            const formData = new FormData(form);
            const path = form.dataset.auth;

            const payload = {
                email: String(formData.get("email") || "").trim(),
                password: String(formData.get("password") || "")
            };

            if (path === "/api/v1/auth/register") {
                payload.fullName = String(formData.get("full_name") || formData.get("fullName") || "").trim();
                payload.phone = String(formData.get("phone") || "").trim();
                const dobVal = String(formData.get("date_of_birth") || formData.get("dateOfBirth") || "").trim();
                if (dobVal) payload.dateOfBirth = dobVal;
                const ageVal = String(formData.get("age") || "").trim();
                if (ageVal !== "") payload.age = Number(ageVal);
                const addrVal = String(formData.get("address") || "").trim();
                if (addrVal) payload.address = addrVal;
                const emergencyVal = String(formData.get("emergency_contact") || formData.get("emergencyContact") || "").trim();
                if (emergencyVal) payload.emergencyContact = emergencyVal;
            }

            button.disabled = true;
            button.textContent = "Please wait...";
            if (message) {
                message.textContent = "";
                message.classList.remove("error-text", "success-text");
            }

            try {
                const response = await fetch(path, {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { "Content-Type": "application/json", Accept: "application/json" },
                    body: JSON.stringify(payload)
                });
                const result = response.status === 204 ? {} : await parseJsonSafe(response);
                if (!response.ok) {
                    throw new Error(result.error?.message || "The request could not be completed.");
                }

                if (path.endsWith("/login")) {
                    const user = result.data?.user;
                    const portalRole = form.dataset.portalRole || bodyMode;

                    if (portalRole === "admin" && user?.role === "patient") {
                        await fetch("/api/v1/auth/logout", { method: "POST", credentials: "same-origin" });
                        throw new Error("This is a patient account. Please sign in using the Patient Login page.");
                    }
                    if (portalRole === "patient" && user && user.role !== "patient") {
                        await fetch("/api/v1/auth/logout", { method: "POST", credentials: "same-origin" });
                        throw new Error("Staff & Admin accounts must sign in using the Admin Login page.");
                    }

                    if (rememberCheckbox?.checked) localStorage.setItem(rememberKey, payload.email);
                    else localStorage.removeItem(rememberKey);

                    const destination = user?.role === "patient" ? "patient-dashboard.html" : "admin-dashboard.html";
                    window.location.assign(destination);
                    return;
                }

                // Registration succeeded
                const registeredEmail = payload.email;
                form.reset();
                const signinTab = document.getElementById("signin-tab");
                if (signinTab) {
                    activateTab(signinTab);
                    if (emailInput) emailInput.value = registeredEmail;
                    const loginMsg = document.getElementById("message");
                    showStatus(loginMsg, "Account created successfully! Please sign in below.", false);
                } else {
                    showStatus(message, "Account created successfully! You can now sign in.", false);
                }
            } catch (error) {
                showStatus(message, error.message || "Could not reach the clinic server. Please try again.", true);
            } finally {
                button.disabled = false;
                button.textContent = originalText;
            }
        });
    });
});
