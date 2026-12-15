document.addEventListener("DOMContentLoaded", () => {
    let token = new URLSearchParams(window.location.search).get("token");
    const requestSection = document.getElementById("requestSection");
    const confirmSection = document.getElementById("confirmSection");
    const requestForm = document.getElementById("resetForm");
    const confirmForm = document.getElementById("confirmForm");
    const requestMessage = document.getElementById("requestMessage");
    const confirmMessage = document.getElementById("confirmMessage");
    const devResetContainer = document.getElementById("devResetContainer");
    const devResetLink = document.getElementById("devResetLink");

    function showConfirmStep(resetToken) {
        token = resetToken;
        if (requestSection) requestSection.hidden = true;
        if (confirmSection) confirmSection.hidden = false;
    }

    if (token) {
        showConfirmStep(token);
    }

    // Wire password visibility toggles
    document.querySelectorAll(".password-toggle").forEach((toggle) => {
        const targetId = toggle.getAttribute("aria-controls");
        const input = targetId ? document.getElementById(targetId) : null;
        if (!input) return;
        toggle.addEventListener("click", () => {
            const visible = input.type === "password";
            input.type = visible ? "text" : "password";
            toggle.textContent = visible ? "🔒" : "👁";
            toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
        });
    });

    function showStatus(el, text, isError) {
        if (!el) return;
        el.textContent = text;
        el.classList.toggle("error-text", isError);
        el.classList.toggle("success-text", !isError);
    }

    async function parseJsonSafe(response) {
        const text = await response.text();
        if (!text) return {};
        try {
            return JSON.parse(text);
        } catch {
            return {};
        }
    }

    requestForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const email = new FormData(requestForm).get("email")?.toString().trim();
        const button = requestForm.querySelector("button[type='submit']");
        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = "Sending...";
        showStatus(requestMessage, "", false);
        requestMessage.classList.remove("error-text", "success-text");
        if (devResetContainer) devResetContainer.style.display = "none";

        try {
            const response = await fetch("/api/v1/auth/password-reset/request", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ email })
            });
            const result = await parseJsonSafe(response);
            if (!response.ok) throw new Error(result.error?.message || "Could not process reset request.");

            const data = result.data || {};
            if (data.devToken && devResetContainer && devResetLink) {
                showStatus(requestMessage, "Password reset link is ready! Click below to enter your new password:", false);
                devResetLink.href = `?token=${encodeURIComponent(data.devToken)}`;
                devResetContainer.style.display = "block";
            } else {
                showStatus(requestMessage, data.message || "If an active account exists, password reset instructions have been sent.", false);
            }
        } catch (error) {
            showStatus(requestMessage, error.message || "Could not reach the clinic server. Please try again.", true);
        } finally {
            button.disabled = false;
            button.textContent = originalText;
        }
    });

    confirmForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const formData = new FormData(confirmForm);
        const password = String(formData.get("password") || "");
        const confirmPassword = String(formData.get("confirmPassword") || "");

        if (password.length < 8) {
            showStatus(confirmMessage, "Password must be at least 8 characters long.", true);
            return;
        }
        if (password !== confirmPassword) {
            showStatus(confirmMessage, "Passwords do not match. Please re-enter.", true);
            return;
        }

        const button = confirmForm.querySelector("button[type='submit']");
        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = "Updating...";
        confirmMessage.textContent = "";
        confirmMessage.classList.remove("error-text", "success-text");

        try {
            const response = await fetch("/api/v1/auth/password-reset/confirm", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ token, password })
            });
            const result = response.status === 204 ? {} : await parseJsonSafe(response);
            if (!response.ok) throw new Error(result.error?.message || "The reset token is invalid or expired.");

            showStatus(confirmMessage, "Password updated successfully! You can now sign in with your new password.", false);
            confirmForm.reset();
        } catch (error) {
            showStatus(confirmMessage, error.message || "Could not reach the clinic server. Please try again.", true);
        } finally {
            button.disabled = false;
            button.textContent = originalText;
        }
    });
});
