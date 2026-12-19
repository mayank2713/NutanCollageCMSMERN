import Counter from "../menu/counter.model.js";
import { getNextSequence } from "../../utils/counter.util.js";
import {
  FrontUser,
  FrontUserAdminActivityLog,
} from "./frontUser.model.js";

const PAGE_SIZE = 10;
const ADMIN_ROLE_NAMES = new Set(["ADMIN", "SUPER ADMIN"]);

const LEGACY_USER_PROJECTION = {
  _id: 0,
  user_id: 1,
  user_full_name: 1,
  user_email: 1,
  user_type: 1,
  username: 1,
  user_mobile: 1,
  user_phone_no: 1,
  designation: 1,
  user_email_verification_status: 1,
  user_email_verification_date: 1,
  user_mobile_verification_status: 1,
  user_mobile_verification_date: 1,
  status: 1,
  user_source: 1,
  add_date: 1,
  modify_datetime_by_admin: 1,
  modify_by_admin: 1,
};

function failure(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw failure("User ID must be a positive integer.");
  }
  return id;
}

function normalizeRoleName(value) {
  return String(value || "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function displayName(value) {
  const name = String(value || "").trim();
  if (!name) return { name: "", nameEncrypted: false };
  if (/^[\da-f]+$/i.test(name)) {
    return { name: null, nameEncrypted: true };
  }
  return { name, nameEncrypted: false };
}

function sanitizeUser(user) {
  const { name, nameEncrypted } = displayName(user.user_full_name);
  return {
    user_id: Number(user.user_id),
    name,
    nameEncrypted,
    username: user.username || "",
    user_email: user.user_email || "",
    user_mobile: user.user_mobile === null || user.user_mobile === undefined
      ? ""
      : String(user.user_mobile),
    user_phone_no: user.user_phone_no || "",
    designation: user.designation || "",
    user_type: Number(user.user_type),
    status: Number(user.status),
    user_source: Number(user.user_source || 0),
    user_email_verification_status: Number(user.user_email_verification_status || 0),
    user_email_verification_date: user.user_email_verification_date || null,
    user_mobile_verification_status: Number(user.user_mobile_verification_status || 0),
    user_mobile_verification_date: user.user_mobile_verification_date || null,
    add_date: user.add_date || null,
    modify_datetime_by_admin: user.modify_datetime_by_admin || null,
    modify_by_admin: Number(user.modify_by_admin || 0),
  };
}

function buildListFilter(query) {
  const filter = { user_type: { $in: [1, 2] } };
  const search = String(query.search || "").trim();

  if (search) {
    const expression = escapeRegExp(search);
    filter.$or = [
      { user_email: { $regex: expression, $options: "i" } },
      { username: { $regex: expression, $options: "i" } },
      {
        $expr: {
          $regexMatch: {
            input: { $convert: { input: "$user_mobile", to: "string", onError: "" } },
            regex: expression,
            options: "i",
          },
        },
      },
    ];
  }

  const statusValue = String(query.status ?? "").trim();
  if (statusValue) {
    const status = Number(statusValue);
    if (![0, 1].includes(status)) {
      throw failure("Status filter must be Pending or Active.");
    }
    filter.status = status;
  }

  return filter;
}

export function hasFrontUserMenuAccess(privilege = {}) {
  return (privilege.menu_ids || []).some((id) => Number(id) === 297);
}

export function canManageFrontUserDetails(privilege = {}) {
  return ADMIN_ROLE_NAMES.has(
    normalizeRoleName(privilege.role_name ?? privilege.roleName)
  );
}

export async function listFrontUsers(query = {}, models = {
  FrontUser,
}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const filter = buildListFilter(query);
  const [users, total] = await Promise.all([
    models.FrontUser.find(filter)
      .select(LEGACY_USER_PROJECTION)
      .sort({ user_id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    models.FrontUser.countDocuments(filter),
  ]);

  return {
    data: users.map(sanitizeUser),
    total,
    page,
    perPage: PAGE_SIZE,
    totalPages: Math.ceil(total / PAGE_SIZE),
  };
}

export async function getFrontUser(userId, privilege = {}, models = {
  FrontUser,
}) {
  if (!canManageFrontUserDetails(privilege)) {
    throw failure("You are not authorized to view these user details.", 403);
  }
  const id = parseId(userId);
  const user = await models.FrontUser.findOne({ user_id: id })
    .select(LEGACY_USER_PROJECTION)
    .lean();
  if (!user) throw failure("User record not found.", 404);
  return sanitizeUser(user);
}

function normalizeEmail(value) {
  const email = String(value || "").trim();
  if (email.length < 2 || email.length > 50 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw failure("Enter a valid email address (2-50 characters).");
  }
  return email;
}

function normalizeMobile(value) {
  const mobile = String(value || "").trim();
  if (!/^\d{10}$/.test(mobile)) {
    throw failure("Mobile number must contain exactly 10 digits.");
  }
  return mobile;
}

function normalizeStatus(value) {
  const status = Number(value);
  if (![0, 1].includes(status)) {
    throw failure("Select Pending or Approve/Active.");
  }
  return status;
}

async function nextAdminActivityLogId(models) {
  if (typeof models.nextAdminActivityLogId === "function") {
    return models.nextAdminActivityLogId();
  }

  const highest = await models.FrontUserAdminActivityLog.findOne()
    .sort({ id: -1 })
    .select({ id: 1 })
    .lean();
  await Counter.findOneAndUpdate(
    { _id: "adminActivityLogId" },
    { $max: { sequence_value: Number(highest?.id || 0) } },
    { upsert: true, returnDocument: "after" }
  ).lean();
  return getNextSequence("adminActivityLogId");
}

async function appendStatusLog(userId, status, email, mobile, adminId, ipAddress, userAgent, now, models) {
  const statusName = status === 1 ? "Active" : "Pending";
  const logData = {
    tbl_users: {
      status: String(status),
      user_email: email,
      user_mobile: mobile,
      access_token: null,
      token_date_time: null,
      user_auth_token_datetime: null,
      modify_datetime_by_admin: now,
      modify_by_admin: String(adminId),
    },
    tbl_users_where_filter: { user_id: String(userId) },
  };

  await models.FrontUserAdminActivityLog.create({
    id: await nextAdminActivityLogId(models),
    log_uid: adminId,
    log_page: "Frontuser/update_user_status",
    log_activity: `Front User #${userId} status changed to ${statusName}`,
    log_user_data: JSON.stringify(logData),
    log_user_agent: userAgent || null,
    log_remote_address: ipAddress || null,
    log_date_time: now,
  });
}

export async function updateFrontUser(
  userId,
  input = {},
  context = {},
  request = {},
  models = { FrontUser, FrontUserAdminActivityLog }
) {
  if (!canManageFrontUserDetails(context)) {
    throw failure("You are not authorized to update user details.", 403);
  }

  const id = parseId(userId);
  const email = normalizeEmail(input.email);
  const mobile = normalizeMobile(input.mobile);
  const status = normalizeStatus(input.status);
  const adminId = parseId(context.adminId);

  const currentUser = await models.FrontUser.findOne({ user_id: id })
    .select({ user_id: 1 })
    .lean();
  if (!currentUser) throw failure("User record not found.", 404);

  const emailDuplicate = await models.FrontUser.exists({
    user_id: { $ne: id },
    user_email: { $regex: `^${escapeRegExp(email)}$`, $options: "i" },
  });
  if (emailDuplicate) throw failure("Email already exists.");

  const mobileDuplicate = await models.FrontUser.exists({
    user_id: { $ne: id },
    user_mobile: { $in: [Number(mobile), mobile] },
  });
  if (mobileDuplicate) throw failure("Mobile already exists.");

  const now = new Date();
  const updated = await models.FrontUser.findOneAndUpdate(
    { user_id: id },
    {
      $set: {
        status,
        user_email: email,
        user_mobile: Number(mobile),
        access_token: null,
        token_date_time: null,
        user_auth_token_datetime: null,
        modify_datetime_by_admin: now,
        modify_by_admin: adminId,
      },
    },
    { new: true, runValidators: true }
  ).lean();
  if (!updated) throw failure("User record not found.", 404);

  try {
    await appendStatusLog(
      id,
      status,
      email,
      mobile,
      adminId,
      request.ipAddress,
      request.userAgent,
      now,
      models
    );
  } catch (error) {
    error.statusCode = 500;
    error.message = "User details were updated, but the admin activity log could not be saved.";
    throw error;
  }

  return sanitizeUser(updated);
}

