
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import Admin from "../admin/admin.model.js";

export const PASSWORD_RESET_TTL_MINUTES = 720;

// Original CMS password policy:
// Minimum 6 characters, maximum 20 characters,
// one uppercase, one lowercase and one number.
const PASSWORD_PATTERN =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[0-9a-zA-Z!@#$%^&*?~]{6,20}$/;

// Escape user input before using it in a regular expression.
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Generate a cryptographically secure reset token.
const generateResetToken = () =>
  crypto.randomBytes(32).toString("base64url");

// Store only the SHA-256 hash of the reset token.
const hashResetToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// Find an active admin using email, mobile or username.

export async function findAdminForPasswordReset(identifier) {
  const value = String(identifier ?? "").trim();

  if (!value || value.length > 100) {
    return null;
  }

  const caseInsensitiveValue = {
    $regex: `^${escapeRegex(value)}$`,
    $options: "i",
  };

  const admin = await Admin.findOne({
    admin_status: 1,
    $or: [
      { admin_email: caseInsensitiveValue },
      { admin_mobile: value },
      { admin_username: caseInsensitiveValue },
    ],
  });

  if (!admin) {
    return null;
  }

  // Development allows username-only accounts.
  // Production requires a registered mobile for SMS delivery.
  if (
    process.env.NODE_ENV === "production" &&
    !admin.admin_mobile?.trim()
  ) {
    return null;
  }

  return admin;
}

// Generate a new reset token and save its hash.
export async function createAdminPasswordResetToken(admin) {
  const token = generateResetToken();

  const expiresAt = new Date(
    Date.now() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000
  );

  admin.password_reset_token_hash = hashResetToken(token);
  admin.password_reset_expires = expiresAt;

  await admin.save();

  return {
    token,
    expiresAt,
  };
}

// Check whether the reset token exists and is still valid.
export async function isAdminPasswordResetTokenValid(token) {
  const value = String(token ?? "").trim();

  if (!value || value.length > 200) {
    return false;
  }

  const admin = await Admin.findOne({
    admin_status: 1,
    password_reset_token_hash: hashResetToken(value),
    password_reset_expires: { $gt: new Date() },
  }).select("admin_id");

  return Boolean(admin);
}

// Validate the new password and confirmation.
export function validateNewPassword(password, confirmPassword) {
  if (
    typeof password !== "string" ||
    !PASSWORD_PATTERN.test(password)
  ) {
    throw new Error(
      "Password must be 6–20 characters and contain at least one uppercase letter, one lowercase letter and one number. Allowed special characters: !@#$%^&*?~"
    );
  }

  if (password !== confirmPassword) {
    throw new Error("Password and confirm password do not match.");
  }
}

// Complete the reset and consume the token atomically.
export async function completeAdminPasswordReset({
  token,
  password,
  confirmPassword,
}) {
  const value = String(token ?? "").trim();

  if (!value || value.length > 200) {
    throw new Error("Invalid or expired password reset link.");
  }

  validateNewPassword(password, confirmPassword);

  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date();

  const admin = await Admin.findOneAndUpdate(
    {
      admin_status: 1,
      password_reset_token_hash: hashResetToken(value),
      password_reset_expires: { $gt: now },
    },
    {
      $set: {
        password_hash: passwordHash,
        must_change_password: false,
        password_updated_at: now,
        last_update_password_date: now,

        // Clear legacy CodeIgniter password fields.
        admin_password: null,
        admin_password_new: null,
        admin_pass_verify_code: "",
        exp_verify_date: null,

        // Consume the reset token.
        password_reset_token_hash: null,
        password_reset_expires: null,

        // Reset failed-login information.
        admin_failed_login_attempts: 0,
        admin_last_failed_login: null,
        failed_login_attempts: 0,
        last_failed_login: null,
        locked_until: null,
      },
      $inc: {
        // Invalidate previously issued sessions.
        auth_token_version: 1,
      },
    },
    { new: true }
  );

  if (!admin) {
    throw new Error("Invalid or expired password reset link.");
  }

  return true;
}
