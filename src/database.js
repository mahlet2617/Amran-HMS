const fs = require("node:fs");
const path = require("node:path");
const mysql = require("mysql2/promise");

function isDatabaseConstraint(error) {
    if (!error) return false;
    const code = String(error.code || "");
    const errno = Number(error.errno);
    return code === "ER_DUP_ENTRY" || errno === 1062 ||
        code === "ER_NO_REFERENCED_ROW_2" || errno === 1452 ||
        code === "ER_ROW_IS_REFERENCED_2" || errno === 1451 ||
        code.includes("CONSTRAINT");
}

function parseSqlStatements(sqlContent) {
    const cleanSql = sqlContent
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^--.*$/gm, "")
        .replace(/^#.*$/gm, "");

    return cleanSql
        .split(";")
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
}

function createDatabase(config = {}) {
    const host = config.dbHost || "localhost";
    const port = Number(config.dbPort || 3306);
    const user = config.dbUser || "root";
    const password = config.dbPassword !== undefined ? config.dbPassword : "";
    const database = config.dbName || "amran_hospital";

    const pool = mysql.createPool({
        host,
        port,
        user,
        password,
        database,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        charset: "utf8mb4"
    });

    async function query(sql, params = []) {
        const [rows] = await pool.query(sql, params);
        return rows;
    }

    async function get(sql, params = []) {
        const [rows] = await pool.query(sql, params);
        return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
    }

    async function all(sql, params = []) {
        const [rows] = await pool.query(sql, params);
        return Array.isArray(rows) ? rows : [];
    }

    async function run(sql, params = []) {
        const [result] = await pool.query(sql, params);
        return {
            changes: result ? result.affectedRows : 0,
            insertId: result ? result.insertId : null
        };
    }

    async function withTransaction(callback) {
        const connection = await pool.getConnection();
        await connection.beginTransaction();
        const tx = {
            async query(sql, params = []) {
                const [rows] = await connection.query(sql, params);
                return rows;
            },
            async get(sql, params = []) {
                const [rows] = await connection.query(sql, params);
                return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
            },
            async all(sql, params = []) {
                const [rows] = await connection.query(sql, params);
                return Array.isArray(rows) ? rows : [];
            },
            async run(sql, params = []) {
                const [result] = await connection.query(sql, params);
                return {
                    changes: result ? result.affectedRows : 0,
                    insertId: result ? result.insertId : null
                };
            }
        };

        try {
            const result = await callback(tx);
            await connection.commit();
            return result;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    async function initSchema() {
        // Ensure database exists
        const adminConn = await mysql.createConnection({ host, port, user, password });
        await adminConn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
        await adminConn.end();

        // Check if legacy incompatible schema exists (e.g. patients table with int primary key)
        const [columns] = await pool.query(
            `SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'patients' AND COLUMN_NAME = 'id'`,
            [database]
        );
        if (columns.length > 0 && String(columns[0].DATA_TYPE).toLowerCase() === "int") {
            // Drop legacy tables that conflict with the 4-role clinic management schema
            await pool.query("SET FOREIGN_KEY_CHECKS = 0");
            await pool.query("DROP TABLE IF EXISTS appointments, patients");
            await pool.query("SET FOREIGN_KEY_CHECKS = 1");
        }

        // Run migration DDL
        const migrationPath = path.join(__dirname, "..", "migrations", "001-init-mysql.sql");
        if (fs.existsSync(migrationPath)) {
            const sqlContent = fs.readFileSync(migrationPath, "utf8");
            const statements = parseSqlStatements(sqlContent);

            for (const statement of statements) {
                await pool.query(statement);
            }
        }

        // Ensure 'age' column exists on existing patients tables
        const [ageCol] = await pool.query(
            `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'patients' AND COLUMN_NAME = 'age'`,
            [database]
        );
        if (ageCol.length === 0) {
            await pool.query("ALTER TABLE `patients` ADD COLUMN `age` INT DEFAULT NULL AFTER `phone`");
        }

        // Insert default clinic settings if empty
        const settingCount = await get("SELECT COUNT(*) AS count FROM clinic_settings");
        if (!settingCount || Number(settingCount.count) === 0) {
            const now = new Date().toISOString();
            const defaultSettings = [
                ["clinic_name", "AMRAN Hospital Specialist Clinic"],
                ["emergency_phone", "991"],
                ["appointment_window_days", "30"],
                ["cancellation_cutoff_hours", "2"]
            ];
            for (const [key, val] of defaultSettings) {
                await run(
                    `INSERT INTO clinic_settings (setting_key, setting_value, updated_at) VALUES (?, ?, ?)
                     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_at = VALUES(updated_at)`,
                    [key, val, now]
                );
            }
        }
    }

    async function close() {
        await pool.end();
    }

    return {
        pool,
        query,
        get,
        all,
        run,
        withTransaction,
        initSchema,
        close
    };
}

module.exports = {
    createDatabase,
    isDatabaseConstraint
};
