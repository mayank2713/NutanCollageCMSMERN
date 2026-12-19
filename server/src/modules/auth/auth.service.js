
import bcrypt from "bcryptjs";
import Admin from "../admin/admin.model.js";

const MAX_FAILED_ATTEMPTS = 3;
const LOCKOUT_MINUTES = 10;

function getPublicAdmin(admin) {
  return {
    admin_id: admin.admin_id,
    admin_username: admin.admin_username,
    admin_fname: admin.admin_fname,
    admin_lname: admin.admin_lname,
    admin_designation: admin.admin_designation,
    must_change_password: admin.must_change_password === true,
  };
}

export async function authenticateAdmin(username, password) {
  const identifier = String(username ?? "").trim();
  const suppliedPassword = String(password ?? "");

  if (!identifier || !suppliedPassword) {
    throw new Error("Username and password are required.");
  }

  const admin = await Admin.findOne({
    admin_username: identifier,
  }).select("+password_hash");

  // Use a generic response to avoid revealing whether the username exists.
  if (!admin || admin.admin_status !== 1 || !admin.password_hash) {
    throw new Error("Invalid username or password.");
  }

  const now = new Date();

  // Check existing lockout.
  if (admin.locked_until && admin.locked_until > now) {
    throw new Error("Account temporarily locked. Please try again later.");
  }

  // Clear an expired lockout window.
  if (admin.locked_until && admin.locked_until <= now) {
    admin.failed_login_attempts = 0;
    admin.last_failed_login = null;
    admin.locked_until = null;
  }

  const passwordMatches = await bcrypt.compare(
    suppliedPassword,
    admin.password_hash
  );

  if (!passwordMatches) {
    admin.failed_login_attempts =
      (admin.failed_login_attempts || 0) + 1;

    admin.last_failed_login = now;

    if (admin.failed_login_attempts >= MAX_FAILED_ATTEMPTS) {
      admin.locked_until = new Date(
        now.getTime() + LOCKOUT_MINUTES * 60 * 1000
      );
    }

    await admin.save();

    if (admin.locked_until) {
      throw new Error("Account temporarily locked. Please try again later.");
    }

    const remaining =
      MAX_FAILED_ATTEMPTS - admin.failed_login_attempts;

    throw new Error(
      `Invalid username or password. ${remaining} attempt(s) remaining.`
    );
  }

  // Reset failed-login state on successful verification.
  admin.failed_login_attempts = 0;
  admin.last_failed_login = null;
  admin.locked_until = null;

  await admin.save();

  return getPublicAdmin(admin);
}
