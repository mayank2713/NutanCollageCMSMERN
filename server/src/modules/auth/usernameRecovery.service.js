import crypto from "node:crypto";
import Admin from "../admin/admin.model.js";

const RECOVERY_TTL_MS = 10 * 60 * 1000;
const recoveryContexts = new Map();

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function maskEmail(email) {
  const value = String(email || "").trim();
  const atIndex = value.indexOf("@");
  if (atIndex <= 0) return "";
  const local = value.slice(0, atIndex);
  const domain = value.slice(atIndex);
  return `${local[0]}*****${domain}`;
}

export function maskMobile(mobile) {
  const digits = String(mobile || "").replace(/\D/g, "");
  const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  if (ten.length < 4) return "";
  return `${ten.slice(0, 2)}${"X".repeat(Math.max(2, ten.length - 4))}${ten.slice(-2)}`;
}

export async function findAdminByUsername(username) {
  const normalized = String(username || "").trim();
  if (!normalized || normalized.length > 100) return null;

  const matches = await Admin.find({
    admin_username: new RegExp(`^${escapeRegex(normalized)}$`, "i"),
    admin_status: 1,
  })
    .limit(2)
    .lean();

  if (matches.length !== 1) {
    return null;
  }
  return matches[0];
}

function pruneExpiredContexts(now = Date.now()) {
  for (const [key, ctx] of recoveryContexts.entries()) {
    if (ctx.expiresAt <= now || ctx.used) {
      recoveryContexts.delete(key);
    }
  }
}

export function createRecoveryContext({ adminId, hasEmail, hasMobile }, now = Date.now()) {
  pruneExpiredContexts(now);
  const recoveryRef = crypto.randomBytes(32).toString("hex");
  recoveryContexts.set(recoveryRef, {
    adminId: Number(adminId),
    hasEmail: Boolean(hasEmail),
    hasMobile: Boolean(hasMobile),
    expiresAt: now + RECOVERY_TTL_MS,
    used: false,
  });
  return recoveryRef;
}

export function consumeRecoveryContext(recoveryRef, method, now = Date.now()) {
  const ref = String(recoveryRef || "").trim();
  if (!ref || !recoveryContexts.has(ref)) {
    return { ok: false, error: "Invalid or expired recovery session. Please start again." };
  }

  const ctx = recoveryContexts.get(ref);
  if (ctx.used || ctx.expiresAt <= now) {
    recoveryContexts.delete(ref);
    return { ok: false, error: "Invalid or expired recovery session. Please start again." };
  }

  if (method !== "email" && method !== "mobile") {
    return { ok: false, error: "Please select a valid delivery method." };
  }

  if (method === "email" && !ctx.hasEmail) {
    return { ok: false, error: "Email delivery is not available for this account." };
  }

  if (method === "mobile" && !ctx.hasMobile) {
    return { ok: false, error: "Mobile delivery is not available for this account." };
  }

  ctx.used = true;
  recoveryContexts.delete(ref);
  return { ok: true, adminId: ctx.adminId };
}
