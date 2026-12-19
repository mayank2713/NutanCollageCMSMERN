import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Admin from "../admin/admin.model.js";
import { sanitizePageHtml } from "../page/page.service.js";
import WebsiteSettings from "./settings.model.js";

const logoDirectory = path.resolve(
  fileURLToPath(new URL("../../../uploads/logo/", import.meta.url))
);

const EDITABLE_FIELDS = [
  "website_name",
  "website_name_en",
  "tag_line_hi",
  "tag_line_en",
  "tag_line_2_hi",
  "tag_line_2_en",
  "cin_no",
  "solgan",
  "timer",
];

const LEGACY_DATE_PATTERN =
  /^(0[1-9]|[1-2][0-9]|3[0-1])-(0[1-9]|1[0-2])-([0-9]{4})$/;

export function createSettingsError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeText(value, fallback = "") {
  if (value === undefined || value === null) return fallback || "";
  return String(value).trim();
}

function normalizeRecordId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw createSettingsError("Invalid Website Settings ID.");
  }
  return id;
}

function parseLegacyDate(value) {
  const match = String(value ?? "").trim().match(LEGACY_DATE_PATTERN);
  if (!match) {
    throw createSettingsError(
      "Last Updated On should be a valid date (DD-MM-YYYY)."
    );
  }

  const [, day, month, year] = match;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  return date;
}

function sanitizeRichText(value, fallback = "") {
  const content = normalizeText(value, fallback);
  return sanitizePageHtml(content).trim();
}

async function verifyUploadedFile(file, field) {
  if (!file) return;

  const filePath = path.resolve(String(file.path || ""));
  if (
    !file.filename ||
    path.basename(file.filename) !== file.filename ||
    path.dirname(filePath) !== logoDirectory
  ) {
    throw createSettingsError(`The uploaded ${field} file could not be verified.`, 500);
  }

  let stats;
  try {
    stats = await fs.stat(filePath);
  } catch (error) {
    console.error(`Website Settings ${field} upload could not be verified:`, error);
    throw createSettingsError(`The uploaded ${field} file could not be verified.`, 500);
  }
  if (!stats.isFile() || stats.size === 0) {
    throw createSettingsError(`The uploaded ${field} file could not be verified.`, 500);
  }
}

export async function listWebsiteSettings() {
  const records = await WebsiteSettings.find({}).sort({ id: 1 }).lean();
  const adminIds = [...new Set(
    records.map((record) => Number(record.edit_by)).filter((id) => id > 0)
  )];
  const admins = adminIds.length
    ? await Admin.find({ admin_id: { $in: adminIds } })
        .select("admin_id admin_fname admin_lname")
        .lean()
    : [];
  const adminNames = new Map(
    admins.map((admin) => [
      Number(admin.admin_id),
      `${admin.admin_fname || ""} ${admin.admin_lname || ""}`.trim(),
    ])
  );

  return records.map((record) => ({
    ...record,
    admin_name: adminNames.get(Number(record.edit_by)) || "",
  }));
}

export async function getWebsiteSettings(id = 1) {
  const recordId = normalizeRecordId(id);
  const settings = await WebsiteSettings.findOne({ id: recordId }).lean();
  if (!settings) {
    throw createSettingsError("Website settings record was not found.", 404);
  }
  return settings;
}

export async function createWebsiteSettings(input, context) {
  const count = await WebsiteSettings.countDocuments({});
  if (count > 0) {
    throw createSettingsError(
      "Record already exists. You can only update this record.",
      409
    );
  }

  const adminId = Number(context?.adminId);
  if (!Number.isSafeInteger(adminId) || adminId < 1) {
    throw createSettingsError("Unable to identify the current administrator.", 401);
  }

  return WebsiteSettings.create({
    id: 1,
    last_updated_on: parseLegacyDate(input.last_updated_on),
    edit_date: new Date(),
    edit_by: adminId,
  });
}

export async function updateWebsiteSettings(id, input, uploads, context) {
  const recordId = normalizeRecordId(id);
  const current = await WebsiteSettings.findOne({ id: recordId }).lean();
  if (!current) {
    throw createSettingsError("Website settings record was not found.", 404);
  }

  const addressHi = sanitizeRichText(input.address_hi, current.address_hi);
  const addressEn = sanitizeRichText(input.address_en, current.address_en);
  if (addressHi.length < 2) {
    throw createSettingsError("Address Hindi must contain at least 2 characters.");
  }
  if (addressEn.length < 2) {
    throw createSettingsError("Address English must contain at least 2 characters.");
  }

  const adminId = Number(context?.adminId);
  if (!Number.isSafeInteger(adminId) || adminId < 1) {
    throw createSettingsError("Unable to identify the current administrator.", 401);
  }

  await verifyUploadedFile(uploads.logo, "logo");
  await verifyUploadedFile(uploads.favicon, "favicon");
  await verifyUploadedFile(uploads.admin_logo, "admin_logo");

  const updates = Object.fromEntries(
    EDITABLE_FIELDS.map((field) => [
      field,
      normalizeText(input[field], current[field]),
    ])
  );
  Object.assign(updates, {
    address_hi: addressHi,
    address_en: addressEn,
    logo: uploads.logo?.filename || current.logo || "",
    favicon: uploads.favicon?.filename || current.favicon || "",
    admin_logo: uploads.admin_logo?.filename || current.admin_logo || "",
    last_updated_on: parseLegacyDate(input.last_updated_on),
    edit_date: new Date(),
    edit_by: adminId,
  });

  const result = await WebsiteSettings.updateOne(
    { id: recordId },
    { $set: updates }
  );
  if (!result.matchedCount) {
    throw createSettingsError("Website settings record was not found.", 404);
  }
  const savedSettings = await getWebsiteSettings(recordId);
  if (
    (uploads.logo && savedSettings.logo !== uploads.logo.filename) ||
    (uploads.favicon && savedSettings.favicon !== uploads.favicon.filename) ||
    (uploads.admin_logo && savedSettings.admin_logo !== uploads.admin_logo.filename)
  ) {
    throw createSettingsError("Uploaded file references were not saved to Website Settings.", 500);
  }
  return savedSettings;
}
