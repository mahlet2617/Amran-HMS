const path = require("node:path");
const express = require("express");
const { createDatabase } = require("./src/database");
const { createApp } = require("./src/app");
const { createMailer } = require("./src/mailer");
const { loadEnvironment, getConfig } = require("./src/config");
const { seedStarterClinicData } = require("./src/seed");

loadEnvironment();
const config = getConfig();
const db = createDatabase(config);

async function startServer() {
    try {
        await db.initSchema();
        await seedStarterClinicData(db);
        console.log(`[OK] Connected to XAMPP MySQL database '${config.dbName}' on ${config.dbHost}:${config.dbPort}.`);
    } catch (error) {
        console.warn(`[WARNING] Database schema initialization warning: ${error.message}`);
    }

    const app = createApp({ db, config, mailer: createMailer(config) });

    app.use((req, res, next) => {
        let decodedPath;
        try {
            decodedPath = decodeURIComponent(req.path);
        } catch {
            return res.status(404).end();
        }
        if (decodedPath.includes("%")) return res.status(404).end();
        const normalizedPath = path.posix.normalize(decodedPath);
        const rootFile = !normalizedPath.slice(1).includes("/") &&
            /\.(?:html|css|js|png|jpg|jpeg|svg|ico)$/i.test(normalizedPath) &&
            !/^\/server\.js$/i.test(normalizedPath);
        const imageFile = normalizedPath.startsWith("/images/");
        if (normalizedPath !== "/" && !rootFile && !imageFile) return res.status(404).end();
        const queryIndex = req.url.indexOf("?");
        req.url = `${normalizedPath}${queryIndex < 0 ? "" : req.url.slice(queryIndex)}`;
        next();
    });

    app.use(express.static(path.join(__dirname), {
        dotfiles: "deny",
        index: "welcome.html",
        setHeaders(res, filePath) {
            if (/\.(?:html|css|js)$/i.test(filePath)) res.setHeader("Cache-Control", "no-cache");
        }
    }));

    const server = app.listen(config.port, () => {
        console.log(`AMRAN Clinic API and Portal listening on http://localhost:${config.port}`);
    });

    let isShuttingDown = false;
    async function shutdown() {
        if (isShuttingDown) return;
        isShuttingDown = true;
        console.log("\nShutting down server...");
        server.close(async () => {
            try {
                await db.close();
                console.log("Database connection closed.");
            } catch (err) {
                console.error("Error closing DB:", err.message);
            }
            process.exit(0);
        });
    }

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
}

startServer().catch((error) => {
    console.error("Failed to start AMRAN Clinic backend:", error);
    process.exit(1);
});
