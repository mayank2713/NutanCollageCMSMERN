import nodemailer from "nodemailer";

export function getSmtpConfig(env = process.env) {
  const host = String(env.SMTP_HOST || "smtp.gmail.com").trim();
  const port = Number(env.SMTP_PORT || 587);
  const secure = String(env.SMTP_SECURE || "false").toLowerCase() === "true";
  const user = String(env.SMTP_USER || "").trim();
  const pass = String(env.SMTP_APP_PASSWORD || "").trim();
  const from = String(env.MAIL_FROM || user || "").trim();

  return { host, port, secure, user, pass, from };
}

export function isSmtpConfigured(env = process.env) {
  const cfg = getSmtpConfig(env);
  return Boolean(cfg.host && cfg.port && cfg.user && cfg.pass && cfg.from);
}

export function createSmtpTransport({
  env = process.env,
  transportFactory = nodemailer.createTransport,
} = {}) {
  const cfg = getSmtpConfig(env);
  if (!cfg.user || !cfg.pass) {
    throw new Error("SMTP credentials are not configured.");
  }

  return transportFactory({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    requireTLS: !cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });
}

export async function verifySmtpConnection({
  env = process.env,
  transportFactory = nodemailer.createTransport,
} = {}) {
  try {
    const transporter = createSmtpTransport({ env, transportFactory });
    await transporter.verify();
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "SMTP verification failed.",
    };
  }
}

export async function sendPasswordResetEmail(
  { to, name, resetUrl },
  {
    env = process.env,
    transportFactory = nodemailer.createTransport,
  } = {}
) {
  if (!to || !resetUrl) {
    return { ok: false, error: "Recipient email and reset URL are required." };
  }

  const cfg = getSmtpConfig(env);
  if (!cfg.user || !cfg.pass || !cfg.from) {
    return { ok: false, error: "SMTP configuration is incomplete." };
  }

  try {
    const transporter = createSmtpTransport({ env, transportFactory });
    const recipientName = String(name || "User").trim();
    const subject = "Nutan College CMS — Password Reset Request";
    const text =
      `Hello ${recipientName},\n\n` +
      `We received a request to reset your Nutan College CMS password.\n` +
      `Open the link below to set a new password (valid for 30 minutes):\n\n` +
      `${resetUrl}\n\n` +
      `If you did not request this, please ignore this email.\n`;
    const html = `
      <p>Hello ${recipientName},</p>
      <p>We received a request to reset your Nutan College CMS password.</p>
      <p><a href="${resetUrl}">Reset Password</a></p>
      <p>This link is valid for 30 minutes and can only be used once.</p>
      <p>If you did not request this, please ignore this email.</p>
    `.trim();

    await transporter.sendMail({
      from: cfg.from,
      to: String(to).trim(),
      subject,
      text,
      html,
    });

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "Failed to send password reset email.",
    };
  }
}
