const readline = require("node:readline");
const { loadEnvironment, getConfig } = require("../src/config");
const { createDatabase } = require("../src/database");
const { hashPassword, validatePassword, randomUUID } = require("../src/security");

function hiddenInput(prompt) {
    return new Promise((resolve, reject) => {
        if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
            // Fallback for non-interactive / non-TTY
            const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
            rl.question(prompt, (answer) => {
                rl.close();
                resolve(answer.trim());
            });
            return;
        }
        process.stdout.write(prompt);
        let value = "";
        const onData = (key) => {
            const character = key.toString();
            if (character === "\u0003") {
                cleanup();
                reject(new Error("Cancelled."));
            } else if (character === "\r" || character === "\n") {
                cleanup();
                process.stdout.write("\n");
                resolve(value);
            } else if (character === "\u007f" || character === "\b") {
                value = value.slice(0, -1);
            } else if (!character.startsWith("\u001b")) {
                value += character;
            }
        };
        const cleanup = () => {
            process.stdin.off("data", onData);
            process.stdin.setRawMode(false);
            process.stdin.pause();
        };
        process.stdin.setRawMode(true);
        process.stdin.resume();
        process.stdin.on("data", onData);
    });
}

async function main() {
    loadEnvironment();
    const config = getConfig();

    let email = process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.trim().toLowerCase() : "";
    let fullName = process.env.ADMIN_NAME ? process.env.ADMIN_NAME.trim() : "";
    let password = process.env.ADMIN_PASSWORD || "";

    if (!email || !fullName || !password) {
        const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
        const ask = (question) => new Promise((resolve) => prompt.question(question, resolve));

        try {
            if (!email) email = (await ask("Admin email: ")).trim().toLowerCase();
            if (!fullName) fullName = (await ask("Admin full name: ")).trim();
            prompt.close();

            if (!password) {
                password = await hiddenInput("Admin password (hidden, min 8 chars): ");
                const confirmation = await hiddenInput("Confirm password (hidden): ");
                if (password !== confirmation) {
                    throw new Error("Passwords do not match.");
                }
            }
        } finally {
            if (!prompt.closed) prompt.close();
        }
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !fullName) {
        throw new Error("A valid email and full name are required.");
    }
    validatePassword(password);

    const db = createDatabase(config);
    try {
        await db.initSchema();
        const existingAdmin = await db.get("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
        if (existingAdmin) {
            throw new Error("An admin account already exists; bootstrap is disabled.");
        }

        const id = randomUUID();
        const passwordHash = await hashPassword(password);
        const now = new Date().toISOString();

        await db.withTransaction(async (tx) => {
            await tx.run(
                `INSERT INTO users (id, email, full_name, password_hash, role, active, created_at, updated_at)
                 VALUES (?, ?, ?, ?, 'admin', 1, ?, ?)`,
                [id, email, fullName, passwordHash, now, now]
            );
            await tx.run(
                `INSERT INTO audit_events (id, actor_id, event_type, target_type, target_id, metadata, created_at)
                 VALUES (?, ?, 'admin.bootstrap_created', 'user', ?, '{}', ?)`,
                [randomUUID(), id, id, now]
            );
        });

        console.log(`[SUCCESS] Initial admin account created successfully for: ${email}`);
    } finally {
        await db.close();
    }
}

main().catch((error) => {
    console.error(`[ERROR] ${error.message}`);
    process.exitCode = 1;
});
