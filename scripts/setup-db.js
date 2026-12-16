const { loadEnvironment, getConfig } = require("../src/config");
const { createDatabase } = require("../src/database");
const { seedStarterClinicData } = require("../src/seed");

async function main() {
    loadEnvironment();
    const config = getConfig();

    console.log("--------------------------------------------------");
    console.log("AMRAN Hospital - Database Setup for XAMPP MySQL");
    console.log("--------------------------------------------------");
    console.log(`Connecting to MySQL host: ${config.dbHost}:${config.dbPort}, user: ${config.dbUser}...`);

    let db;
    try {
        db = createDatabase(config);
        await db.initSchema();
        console.log(`[OK] Database '${config.dbName}' and tables initialized successfully.`);

        await seedStarterClinicData(db);
        console.log("[OK] Starter departments, services, doctors, and schedules verified.");

        console.log("--------------------------------------------------");
        console.log("Database setup is complete!");
        console.log("Next steps:");
        console.log("  1. Create an admin account: npm run create-admin");
        console.log("  2. Start the clinic backend: npm start");
        console.log("--------------------------------------------------");
    } catch (error) {
        console.error("\n[ERROR] Database setup failed:", error.message);
        if (error.code === "ECONNREFUSED") {
            console.error("Could not connect to MySQL server. Please make sure XAMPP is running and MySQL module is started on port 3306.");
        }
        process.exitCode = 1;
    } finally {
        if (db) await db.close();
    }
}

main();
