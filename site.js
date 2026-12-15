document.addEventListener("DOMContentLoaded", () => {
    const header = document.querySelector(".header");
    const navigation = header?.querySelector(".navbar");

    if (!header || !navigation) {
        console.error("AMRAN navigation could not initialize: header or navigation is missing.");
        return;
    }

    navigation.id = navigation.id || "site-navigation";
    navigation.setAttribute("aria-label", "Main navigation");

    const menuToggle = document.createElement("button");
    menuToggle.className = "menu-toggle";
    menuToggle.type = "button";
    menuToggle.setAttribute("aria-controls", navigation.id);
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");

    for (let index = 0; index < 3; index += 1) {
        menuToggle.appendChild(document.createElement("span"));
    }

    header.insertBefore(menuToggle, navigation);

    const mobileViewport = window.matchMedia("(max-width: 980px)");
    let menuIsOpen = false;

    function updateNavigation() {
        const isMobile = mobileViewport.matches;
        menuToggle.hidden = !isMobile;

        if (!isMobile) {
            menuIsOpen = false;
        }

        navigation.hidden = isMobile && !menuIsOpen;
        menuToggle.setAttribute("aria-expanded", String(isMobile && menuIsOpen));
        menuToggle.setAttribute(
            "aria-label",
            menuIsOpen ? "Close navigation menu" : "Open navigation menu"
        );
    }

    function closeMenu() {
        menuIsOpen = false;
        updateNavigation();
    }

    menuToggle.addEventListener("click", () => {
        menuIsOpen = !menuIsOpen;
        updateNavigation();
    });

    navigation.addEventListener("click", (event) => {
        if (event.target instanceof Element && event.target.closest("a")) {
            closeMenu();
        }
    });

    header.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && menuIsOpen) {
            closeMenu();
            menuToggle.focus();
        }
    });

    mobileViewport.addEventListener("change", updateNavigation);
    updateNavigation();

    // Update header action bar if the user already has an active session
    const headerAction = header.querySelector(".header-action");
    if (headerAction && !headerAction.dataset.staticAuth) {
        fetch("/api/v1/auth/me", { credentials: "same-origin" })
            .then((res) => (res.ok ? res.json() : null))
            .then((payload) => {
                const user = payload?.data?.user;
                if (!user) return;
                const isPatient = user.role === "patient";
                const dashboardHref = isPatient ? "patient-dashboard.html" : "admin-dashboard.html";
                const dashboardLabel = isPatient ? "My Portal" : `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard`;
                const roleIcon = user.role === "admin" ? "🛡️" : user.role === "doctor" ? "🩺" : user.role === "receptionist" ? "📋" : "👤";

                const pill = document.createElement("a");
                pill.href = dashboardHref;
                pill.className = "logged-user-pill";
                pill.title = `Open ${dashboardLabel}`;
                pill.textContent = `${roleIcon} ${user.fullName} `;
                const badge = document.createElement("small");
                badge.textContent = `(${dashboardLabel})`;
                pill.appendChild(badge);

                const logoutBtn = document.createElement("button");
                logoutBtn.type = "button";
                logoutBtn.className = "btn-nav-logout";
                logoutBtn.textContent = "Logout";
                logoutBtn.addEventListener("click", async () => {
                    await fetch("/api/v1/auth/logout", { method: "POST", credentials: "same-origin" });
                    window.location.assign("welcome.html");
                });

                headerAction.replaceChildren(pill, logoutBtn);
            })
            .catch(() => {});
    }
});
