const fs = require("node:fs");
const path = require("node:path");

function loadEnvironment(file = path.join(__dirname, "..", ".env")) {
    if (!fs.existsSync(file)) return;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
        const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
        if (!match || match[1] in process.env) continue;
        const value = match[2].replace(/^(['"])(.*)\1$/, "$2");
        process.env[match[1]] = value;
    }
}

function getConfig() {
    return {
        nodeEnv: process.env.NODE_ENV || "development",
        port: Number(process.env.PORT || 3000),
        appOrigin: process.env.APP_ORIGIN || "http://localhost:3000",
        dbHost: process.env.DB_HOST || "localhost",
        dbPort: Number(process.env.DB_PORT || 3306),
        dbUser: process.env.DB_USER || "root",
        dbPassword: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : "",
        dbName: process.env.DB_NAME || "amran_hospital",
        cookieName: process.env.SESSION_COOKIE_NAME || "clinic_session",
        sessionTtlHours: Number(process.env.SESSION_TTL_HOURS || 8),
        resetTtlMinutes: Number(process.env.RESET_TOKEN_TTL_MINUTES || 30),
        smtpHost: process.env.SMTP_HOST || "",
        smtpPort: Number(process.env.SMTP_PORT || 587),
        smtpSecure: process.env.SMTP_SECURE === "true",
        smtpUser: process.env.SMTP_USER || "",
        smtpPassword: process.env.SMTP_PASSWORD || "",
        smtpFrom: process.env.SMTP_FROM || "",
        publicBaseUrl: process.env.PUBLIC_BASE_URL || process.env.APP_ORIGIN || "http://localhost:3000"
    };
}

module.exports = { loadEnvironment, getConfig };
