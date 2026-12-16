const { promisify } = require("node:util");
const { randomBytes, randomUUID, scrypt: scryptCallback, timingSafeEqual, createHash } = require("node:crypto");

const scrypt = promisify(scryptCallback);

function newToken() {
    return randomBytes(32).toString("base64url");
}

function tokenHash(token) {
    return createHash("sha256").update(token).digest("hex");
}

async function hashPassword(password) {
    const salt = randomBytes(16);
    const derived = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 });
    return `scrypt$16384$8$1$${salt.toString("base64url")}$${Buffer.from(derived).toString("base64url")}`;
}

async function verifyPassword(password, encoded) {
    const [scheme, n, r, p, saltValue, hashValue] = encoded.split("$");
    if (scheme !== "scrypt" || n !== "16384" || r !== "8" || p !== "1" || !saltValue || !hashValue) return false;
    const expected = Buffer.from(hashValue, "base64url");
    const salt = Buffer.from(saltValue, "base64url");
    if (expected.length !== 64 || salt.length !== 16) return false;
    const actual = Buffer.from(await scrypt(password, salt, expected.length, {
        N: Number(n),
        r: Number(r),
        p: Number(p)
    }));
    return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function validatePassword(password) {
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
        throw Object.assign(new Error("Password must be between 8 and 128 characters."), {
            status: 400,
            code: "INVALID_PASSWORD"
        });
    }
}

module.exports = { newToken, tokenHash, hashPassword, verifyPassword, validatePassword, randomUUID };
