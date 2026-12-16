<?php
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    chdir(__DIR__ . '/sample');
    require __DIR__ . '/sample/login.php';
    exit;
}

session_start();
if (empty($_SESSION['logout_token'])) {
    $_SESSION['logout_token'] = bin2hex(random_bytes(32));
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Patient Portal - AMRAN Hospital</title>
    <link rel="stylesheet" href="login.css">
</head>
<body>
    <header class="header">
        <a href="welcome.html" class="logo" aria-label="AMRAN Hospital home">
            <img src="images/logo.jpg.png" alt="AMRAN Hospital Logo">
        </a>
        <div class="header-action">
            <?php if (isset($_SESSION['patient_id'])): ?>
                <form action="logout.php" method="POST" class="logout-form">
                    <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($_SESSION['logout_token'], ENT_QUOTES, 'UTF-8') ?>">
                    <button type="submit" class="btn-nav-logout">Logout</button>
                </form>
            <?php else: ?>
                <a href="login.php" class="btn-nav-login" aria-current="page">👤 Patient Login</a>
            <?php endif; ?>
        </div>
        <nav class="navbar" aria-label="Main navigation">
            <a href="welcome.html">Home</a>
            <a href="about.html">About</a>
            <a href="services.html">Services</a>
            <a href="appointment.html">Book Appointment</a>
            <a href="contact.html">Contact</a>
        </nav>
    </header>

    <section class="login-hero">
        <h1>Patient &amp; Staff Portal</h1>
        <p>Access your medical records, check laboratory test results, and manage appointments securely.</p>
    </section>

    <main class="container">
        <div class="portal-grid">
            <section class="portal-info" aria-labelledby="portal-heading">
                <h2 id="portal-heading">Secure Healthcare Access</h2>
                <p class="lead-text">AMRAN Hospital’s digital portal allows patients and medical staff to safely manage healthcare services in one place.</p>

                <div class="feature-card">
                    <div class="feature-icon" aria-hidden="true">📋</div>
                    <div class="feature-text">
                        <h3>Diagnostic Reports</h3>
                        <p>View laboratory tests and diagnostic findings 24/7.</p>
                    </div>
                </div>

                <div class="feature-card">
                    <div class="feature-icon" aria-hidden="true">📅</div>
                    <div class="feature-text">
                        <h3>Doctor Appointments</h3>
                        <p>Book consultations and view upcoming doctor visits.</p>
                    </div>
                </div>

                <div class="feature-card">
                    <div class="feature-icon" aria-hidden="true">💊</div>
                    <div class="feature-text">
                        <h3>Pharmacy Prescriptions</h3>
                        <p>Track prescription refills and medical treatments.</p>
                    </div>
                </div>

                <div class="help-box">
                    Need technical assistance or locked out?<br>
                    Contact Portal Helpdesk: <a href="contact.html">(+251) 919-26262 6</a>
                </div>
            </section>

            <section class="login-card" aria-label="Patient account">
                <div class="auth-tabs" role="tablist" aria-label="Account access">
                    <button class="tab-btn active" id="signin-tab" type="button" role="tab"
                            aria-selected="true" aria-controls="signin-panel" data-panel="signin-panel">
                        Sign In
                    </button>
                    <button class="tab-btn" id="signup-tab" type="button" role="tab"
                            aria-selected="false" aria-controls="signup-panel" data-panel="signup-panel" tabindex="-1">
                        Create Account
                    </button>
                </div>

                <div class="auth-panel active" id="signin-panel" role="tabpanel" aria-labelledby="signin-tab">
                    <h2>Account Sign In</h2>
                    <p class="subtitle">Please enter your registered email and password</p>
                    <form id="loginForm" action="login.php" method="POST">
                        <div class="input-group">
                            <label for="email">Email Address</label>
                            <div class="input-box">
                                <input type="email" id="email" name="email" placeholder="name@example.com" autocomplete="email" required>
                            </div>
                        </div>

                        <div class="input-group">
                            <label for="password">Password</label>
                            <div class="input-box">
                                <input type="password" id="password" name="password" placeholder="Enter your password" autocomplete="current-password" required>
                                <button class="password-toggle" type="button" aria-label="Show password" aria-controls="password">👁</button>
                            </div>
                        </div>

                        <div class="remember-forgot">
                            <label><input type="checkbox" id="remember" name="remember"> Remember me</label>
                            <a href="contact.html">Forgot Password?</a>
                        </div>
                        <p id="message" class="message" aria-live="polite"></p>
                        <button class="submit-button" type="submit">Sign In</button>
                    </form>
                </div>

                <div class="auth-panel" id="signup-panel" role="tabpanel" aria-labelledby="signup-tab" hidden>
                    <h2>Create Account</h2>
                    <p class="subtitle">Please fill in your details to register</p>
                    <form action="signup_process.php" method="POST">
                        <div class="input-group">
                            <label for="full-name">Full Name</label>
                            <div class="input-box">
                                <input type="text" id="full-name" name="full_name" placeholder="e.g. Abebe Kebede" autocomplete="name" required>
                            </div>
                        </div>

                        <div class="input-group">
                            <label for="signup-email">Email Address</label>
                            <div class="input-box">
                                <input type="email" id="signup-email" name="email" placeholder="patient@example.com" autocomplete="email" required>
                            </div>
                        </div>

                        <div class="input-group">
                            <label for="phone">Phone Number</label>
                            <div class="input-box">
                                <input type="tel" id="phone" name="phone" placeholder="+251 9..." autocomplete="tel" required>
                            </div>
                        </div>

                        <div class="input-group">
                            <label for="signup-password">Create Password</label>
                            <div class="input-box">
                                <input type="password" id="signup-password" name="password" placeholder="At least 8 characters" autocomplete="new-password" minlength="8" required>
                            </div>
                        </div>

                        <button class="submit-button" type="submit">Create Account</button>
                    </form>
                </div>
            </section>
        </div>
    </main>

    <footer>
        <p>&copy; 2026 AMRAN Hospital. All rights reserved. Your health is our mission.</p>
    </footer>

    <script>
        const tabButtons = document.querySelectorAll(".tab-btn");
        const authPanels = document.querySelectorAll(".auth-panel");

        function activateTab(button) {
            const selectedPanel = button.dataset.panel;

            tabButtons.forEach((tab) => {
                const isActive = tab === button;
                tab.classList.toggle("active", isActive);
                tab.setAttribute("aria-selected", String(isActive));
                tab.tabIndex = isActive ? 0 : -1;
            });

            authPanels.forEach((panel) => {
                const isActive = panel.id === selectedPanel;
                panel.hidden = !isActive;
                panel.classList.toggle("active", isActive);
            });
        }

        tabButtons.forEach((button, index) => {
            button.addEventListener("click", () => activateTab(button));
            button.addEventListener("keydown", (event) => {
                if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                    event.preventDefault();
                    const nextIndex = (index + (event.key === "ArrowRight" ? 1 : tabButtons.length - 1)) % tabButtons.length;
                    tabButtons[nextIndex].focus();
                    activateTab(tabButtons[nextIndex]);
                }
            });
        });

        document.querySelector(".password-toggle").addEventListener("click", (event) => {
            const passwordInput = document.getElementById("password");
            const isPassword = passwordInput.type === "password";
            passwordInput.type = isPassword ? "text" : "password";
            event.currentTarget.textContent = isPassword ? "🔒" : "👁";
            event.currentTarget.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
        });
    </script>
</body>
</html>
