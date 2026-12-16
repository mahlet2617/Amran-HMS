const nodemailer = require("nodemailer");

function createMailer(config) {
    const configured = Boolean(config.smtpHost && config.smtpFrom);

    return {
        configured,
        async sendPasswordReset(email, token) {
            if (!configured) {
                throw Object.assign(new Error("Password reset email is not configured."), {
                    status: 503,
                    code: "EMAIL_UNAVAILABLE"
                });
            }

            const transport = nodemailer.createTransport({
                host: config.smtpHost,
                port: Number(config.smtpPort || 587),
                secure: Boolean(config.smtpSecure),
                requireTLS: !config.smtpSecure,
                auth: config.smtpUser ? { user: config.smtpUser, pass: config.smtpPassword } : undefined
            });
            const resetUrl = new URL("/reset-password.html", config.publicBaseUrl);
            resetUrl.searchParams.set("token", token);
            await transport.sendMail({
                from: config.smtpFrom,
                to: email,
                subject: "Reset your AMRAN Hospital password",
                text: `Use this one-time link within 30 minutes to reset your password:\n\n${resetUrl}\n\nIf you did not request this, ignore this message.`
            });
        }
    };
}

module.exports = { createMailer };
