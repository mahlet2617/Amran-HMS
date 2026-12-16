const { loadEnvironment, getConfig } = require("../src/config");
const { createDatabase } = require("../src/database");

async function main() {
    loadEnvironment();
    const config = getConfig();
    const db = createDatabase(config);

    try {
        await db.initSchema();
        const result = await db.run("DELETE FROM users WHERE role = 'admin'");
        console.log("--------------------------------------------------");
        console.log(`[OK] የቀድሞው አድሚን በተሳካ ሁኔታ ተሰርዟል! (${result.changes} ተሰርዟል)`);
        console.log("አሁን አዲስ አድሚን ለመፍጠር የሚከተለውን ያሂዱ:");
        console.log("  npm run create-admin");
        console.log("--------------------------------------------------");
    } catch (err) {
        console.error("[ERROR] አድሚኑን መሰረዝ አልተቻለም:", err.message);
    } finally {
        await db.close();
    }
}

main();
