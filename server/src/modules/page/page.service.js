import mongoose from "mongoose";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sanitizeHtml from "sanitize-html";
import Admin from "../admin/admin.model.js";
import Counter from "../menu/counter.model.js";
import { getNextSequence } from "../../utils/counter.util.js";
import Page from "./page.model.js";
import PageLog from "./pageLog.model.js";

const PAGE_COUNTER = "cmsPageId";
const PAGE_LOG_COUNTER = "cmsPageLogId";
const PROTECTED_PAGE_SLUGS = new Set([
  "home-page-alert",
  "latest-alert-dept-user",
  "auction-instructions-page",
]);
const READ_ONLY_PAGE_SLUGS = new Set([
  "home-page-alert",
  "latest-alert-dept-user",
]);
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;
const PAGE_UPLOAD_DIRECTORY = fileURLToPath(
  new URL("../../../uploads/pages/", import.meta.url)
);
const SORT_FIELDS = new Set([
  "page_id",
  "page_title_hi",
  "page_title_en",
  "page_added_date",
  "page_added_by",
  "page_edit_date",
  "page_edit_by",
  "page_status",
  "is_delete",
  "is_default",
]);

const pageFields = [
  "page_title_hi",
  "page_description_hi",
  "page_title_en",
  "page_description_en",
  "pre_url",
  "page_url",
  "page_added_date",
  "page_added_by",
  "page_edit_date",
  "page_edit_by",
  "page_status",
  "meta_title",
  "meta_keyword",
  "meta_desc",
  "is_default",
  "is_delete",
];

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeSlug(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizePageInput(input) {
  const pageUrl = normalizeSlug(input.page_url);
  return {
    page_title_hi: String(input.page_title_hi || "").trim(),
    page_description_hi: String(input.page_description_hi || ""),
    page_title_en: String(input.page_title_en || "").trim(),
    page_description_en: String(input.page_description_en || ""),
    pre_url: "page/content/",
    page_url: pageUrl,
    page_status: Number(input.page_status),
    meta_title: String(input.meta_title || "").trim(),
    meta_keyword: String(input.meta_keyword || "").trim(),
    meta_desc: String(input.meta_desc || "").trim(),
  };
}

function validatePageInput(page) {
  const errors = [];
  for (const [field, label] of [
    ["page_title_hi", "Hindi Title"],
    ["page_title_en", "English Title"],
  ]) {
    const length = page[field].length;
    if (length < 2 || length > 255) {
      errors.push(`${label} must be between 2 and 255 characters.`);
    }
  }

  if (!page.page_description_hi.trim()) {
    errors.push("Hindi Description is required.");
  }
  if (!page.page_description_en.trim()) {
    errors.push("English Description is required.");
  }
  if (page.page_url.length < 2 || page.page_url.length > 100) {
    errors.push("Page URL must be between 2 and 100 characters.");
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.page_url)) {
    errors.push("Page URL may contain only letters, numbers, and hyphens.");
  }
  if (![0, 1].includes(page.page_status)) {
    errors.push("Please select a valid publication status.");
  }

  for (const [field, label] of [
    ["meta_title", "Meta Title"],
    ["meta_keyword", "Meta Keywords"],
    ["meta_desc", "Meta Description"],
  ]) {
    if (page[field].length > 200) {
      errors.push(`${label} must not exceed 200 characters.`);
    }
  }

  if (errors.length) throw createError(errors.join(" "));
}

async function ensureUniquePageFields(page, excludedId = null, session = null) {
  const exclusions = excludedId ? { page_id: { $ne: excludedId } } : {};
  const checks = [
    ["page_url", page.page_url, "Page URL"],
    ["page_title_hi", page.page_title_hi, "Hindi Title"],
    ["page_title_en", page.page_title_en, "English Title"],
  ];

  for (const [field, value, label] of checks) {
    const existing = await Page.exists({
      ...exclusions,
      [field]: { $regex: `^${escapeRegExp(value)}$`, $options: "i" },
    }).session(session);
    if (existing) throw createError(`${label} already exists.`, 409);
  }
}

async function initializeCounter(name, Model, field) {
  const highest = await Model.findOne()
    .sort({ [field]: -1 })
    .select({ [field]: 1 })
    .lean();

  await Counter.findOneAndUpdate(
    { _id: name },
    { $max: { sequence_value: Number(highest?.[field] || 0) } },
    { upsert: true, new: true }
  );
}

function makeSnapshot(page, logId, adminId, now) {
  const snapshot = {};
  for (const field of pageFields) snapshot[field] = page[field];
  return {
    log_id: logId,
    page_id: page.page_id,
    ...snapshot,
    log_created_by: adminId,
    log_created_on: now,
  };
}

async function writePageLog(page, adminId, session) {
  const logId = await getNextSequence(PAGE_LOG_COUNTER, session);
  await PageLog.create(
    [makeSnapshot(page, logId, adminId, new Date())],
    { session }
  );
}

function normalizePageId(value) {
  const pageId = Number(value);
  if (!Number.isSafeInteger(pageId) || pageId <= 0) {
    throw createError("Invalid Page ID.", 400);
  }
  return pageId;
}

function assertCanEditPage(page, roleId) {
  const slug = String(page.page_url || "").toLowerCase();
  if (
    slug === "auction-instructions-page" &&
    Number(roleId) !== 1
  ) {
    throw createError("Only Super Admin can edit this page.", 403);
  }
  if (READ_ONLY_PAGE_SLUGS.has(slug)) {
    throw createError("This page is read-only.", 403);
  }
  if (PROTECTED_PAGE_SLUGS.has(slug) && Number(roleId) !== 1) {
    throw createError("Only Super Admin can edit this page.", 403);
  }
}

function applyReadOnlyFlag(page, roleId) {
  const slug = String(page.page_url || "").toLowerCase();
  return {
    ...page,
    read_only:
      READ_ONLY_PAGE_SLUGS.has(slug) ||
      (slug === "auction-instructions-page" && Number(roleId) !== 1),
  };
}

async function administratorNames(rows) {
  const adminIds = [
    ...new Set(
      rows.flatMap((row) => [
        Number(row.page_added_by),
        Number(row.page_edit_by),
      ]).filter(Boolean)
    ),
  ];
  if (!adminIds.length) {
    return rows.map((row) => ({ ...row, admin_name: "", edited_name: "" }));
  }

  const admins = await Admin.find({ admin_id: { $in: adminIds } })
    .select("admin_id admin_username admin_upm_id")
    .lean();
  const adminMap = new Map(
    admins.map((admin) => [
      Number(admin.admin_id),
      admin.admin_username || "",
    ])
  );
  return rows.map((row) => ({
    ...row,
    admin_name: adminMap.get(Number(row.page_added_by)) || "",
    edited_name: adminMap.get(Number(row.page_edit_by)) || "",
  }));
}

export function sanitizePageHtml(value) {
  return sanitizeHtml(String(value || ""), {
    allowedTags: [
      "a", "abbr", "address", "article", "aside", "b", "blockquote", "br",
      "caption", "center", "cite", "code", "dd", "del", "details", "div",
      "dl", "dt", "em", "figcaption", "figure", "h1", "h2", "h3", "h4",
      "h5", "h6", "hr", "i", "iframe", "img", "ins", "li", "ol", "p",
      "pre", "section", "small", "span", "strong", "sub", "sup", "table",
      "tbody", "td", "tfoot", "th", "thead", "tr", "u", "ul",
    ],
    allowedAttributes: {
      "*": ["class", "id", "title", "style", "role", "aria-label"],
      a: ["href", "name", "target", "rel"],
      iframe: ["src", "title", "width", "height", "frameborder", "allow", "allowfullscreen", "loading"],
      img: ["src", "alt", "title", "width", "height", "loading", "style"],
      td: ["colspan", "rowspan", "width", "style"],
      th: ["colspan", "rowspan", "scope", "width", "style"],
    },
    allowedStyles: {
      "*": {
        "background-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i, /^transparent$/i],
        "border": [/^[\w\s#.,()-]+$/],
        "border-collapse": [/^(collapse|separate)$/],
        "border-color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i],
        "border-style": [/^(none|solid|dashed|dotted|double)$/],
        "border-width": [/^[\d.]+(px|pt|em|%)?$/],
        "color": [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i, /^[a-z]+$/i],
        "font-family": [/^[\w\s,'"-]+$/],
        "font-size": [/^[\d.]+(px|pt|em|rem|%)$/],
        "font-style": [/^(normal|italic|oblique)$/],
        "font-weight": [/^(normal|bold|[1-9]00)$/],
        height: [/^[\d.]+(px|pt|em|%)$/],
        "line-height": [/^[\d.]+(px|pt|em|%)?$/],
        margin: [/^[\d.\s-]+(px|pt|em|%)?$/],
        "margin-bottom": [/^[\d.]+(px|pt|em|%)$/],
        "margin-left": [/^[\d.]+(px|pt|em|%)$/],
        "margin-right": [/^[\d.]+(px|pt|em|%)$/],
        "margin-top": [/^[\d.]+(px|pt|em|%)$/],
        "padding": [/^[\d.\s]+(px|pt|em|%)?$/],
        "text-align": [/^(left|right|center|justify)$/],
        "text-decoration": [/^(none|underline|line-through)$/],
        "vertical-align": [/^(top|middle|bottom|baseline)$/],
        width: [/^[\d.]+(px|pt|em|%)$/],
      },
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedIframeHostnames: [
      "www.google.com",
      "maps.google.com",
      "www.youtube.com",
      "youtube.com",
      "www.youtube-nocookie.com",
    ],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }, true),
    },
  });
}

export async function listPages(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Number.parseInt(query.limit, 10) || DEFAULT_PAGE_SIZE)
  );
  const search = String(query.search || "").trim();
  const filter = {};
  if (search) {
    const pattern = new RegExp(escapeRegExp(search), "i");
    filter.$or = [
      { page_title_hi: pattern },
      { page_title_en: pattern },
      { page_url: pattern },
    ];
  }
  for (const flag of ["page_status", "is_delete", "is_default"]) {
    if (query[flag] === "0" || query[flag] === "1") {
      filter[flag] = Number(query[flag]);
    }
  }

  const sortBy = SORT_FIELDS.has(query.sort) ? query.sort : "page_id";
  const sortDirection = query.direction === "asc" ? 1 : -1;
  const [total, rows] = await Promise.all([
    Page.countDocuments(filter),
    Page.find(filter)
      .sort({ [sortBy]: sortDirection, page_id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  return {
    data: await administratorNames(rows),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getPageById(value, roleId) {
  const pageId = normalizePageId(value);
  const page = await Page.findOne({ page_id: pageId }).lean();
  if (!page) throw createError("Page not found.", 404);
  if (
    String(page.page_url).toLowerCase() === "auction-instructions-page" &&
    Number(roleId) !== 1
  ) {
    throw createError("Only Super Admin can view this page.", 403);
  }
  return applyReadOnlyFlag(page, roleId);
}

export async function createPage(input, adminId) {
  const pageInput = normalizePageInput(input);
  validatePageInput(pageInput);
  const now = new Date();
  await initializeCounter(PAGE_COUNTER, Page, "page_id");
  await initializeCounter(PAGE_LOG_COUNTER, PageLog, "log_id");

  const session = await mongoose.startSession();
  let created;
  try {
    await session.withTransaction(async () => {
      await ensureUniquePageFields(pageInput, null, session);
      const pageId = await getNextSequence(PAGE_COUNTER, session);
      const document = {
        ...pageInput,
        page_id: pageId,
        page_added_date: now,
        page_added_by: Number(adminId) || 0,
        page_edit_date: now,
        page_edit_by: Number(adminId) || 0,
        is_default: 0,
        is_delete: 0,
      };
      [created] = await Page.create([document], { session });
      await writePageLog(document, Number(adminId) || 0, session);
    });
  } catch (error) {
    if (error.code === 11000) throw createError("Page URL or title already exists.", 409);
    throw error;
  } finally {
    await session.endSession();
  }
  return created.toObject();
}

export async function updatePage(value, input, adminId, roleId) {
  const pageId = normalizePageId(value);
  const current = await Page.findOne({ page_id: pageId }).lean();
  if (!current) throw createError("Page not found.", 404);
  assertCanEditPage(current, roleId);

  const pageInput = normalizePageInput(input);
  validatePageInput(pageInput);
  const now = new Date();
  await initializeCounter(PAGE_LOG_COUNTER, PageLog, "log_id");

  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      await ensureUniquePageFields(pageInput, pageId, session);
      updated = await Page.findOneAndUpdate(
        { page_id: pageId },
        {
          $set: {
            ...pageInput,
            page_edit_date: now,
            page_edit_by: Number(adminId) || 0,
          },
        },
        { new: true, runValidators: false, session }
      ).lean();
      if (!updated) throw createError("Page not found.", 404);
      await writePageLog(updated, Number(adminId) || 0, session);
    });
  } catch (error) {
    if (error.code === 11000) throw createError("Page URL or title already exists.", 409);
    throw error;
  } finally {
    await session.endSession();
  }
  return updated;
}

export async function setDefaultPage(value) {
  const pageId = normalizePageId(value);
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const page = await Page.findOne({ page_id: pageId }).session(session);
      if (!page) throw createError("Page not found.", 404);
      await Page.updateMany(
        { is_default: 1 },
        { $set: { is_default: 0 } },
        { session }
      );
      await Page.updateOne(
        { page_id: pageId },
        { $set: { is_default: 1 } },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }
  return Page.findOne({ page_id: pageId }).lean();
}

export async function softDeletePage(value) {
  const pageId = normalizePageId(value);
  const page = await Page.findOneAndUpdate(
    { page_id: pageId, is_delete: { $ne: 1 } },
    { $set: { is_delete: 1 } },
    { new: true }
  ).lean();
  if (!page) throw createError("Page not found or already deleted.", 404);
  return page;
}

export async function getDefaultPublicPage() {
  const page = await Page.findOne({
    is_default: 1,
    page_status: 1,
    is_delete: 0,
  }).lean();
  if (!page) throw createError("No published default page is available.", 404);
  return {
    ...page,
    page_description_hi: sanitizePageHtml(page.page_description_hi),
    page_description_en: sanitizePageHtml(page.page_description_en),
  };
}

export async function searchPublicPages(query) {
  const term = String(query.q || "").trim();
  if (!term) return { data: [], pagination: { page: 1, limit: 5, total: 0, totalPages: 0 } };
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = 5;
  const search = new RegExp(escapeRegExp(term), "i");
  const filter = {
    page_status: 1,
    is_delete: 0,
    $or: [
      { page_title_hi: search },
      { page_title_en: search },
      { page_description_hi: search },
      { page_description_en: search },
    ],
  };
  const [total, rows] = await Promise.all([
    Page.countDocuments(filter),
    Page.find(filter)
      .select("page_id page_title_hi page_title_en page_url meta_title meta_desc")
      .sort({ page_title_en: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  return {
    data: rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function recordPageImageUpload(file) {
  if (!file) throw createError("Choose an image to upload.", 400);
  const fileHandle = await fs.open(file.path, "r");
  const header = Buffer.alloc(12);
  try {
    await fileHandle.read(header, 0, header.length, 0);
  } finally {
    await fileHandle.close();
  }
  const isPng = header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
  const isGif = header.toString("ascii", 0, 3) === "GIF";
  const isWebp = header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP";
  if (!isPng && !isJpeg && !isGif && !isWebp) {
    await fs.unlink(file.path);
    throw createError("Only valid PNG, JPEG, GIF, or WebP images can be uploaded.", 415);
  }
  return `/uploads/pages/${encodeURIComponent(file.filename)}`;
}

export async function listPageImages() {
  const entries = await fs.readdir(PAGE_UPLOAD_DIRECTORY, {
    withFileTypes: true,
  });
  return entries
    .filter(
      (entry) =>
        entry.isFile() && /\.(?:jpe?g|png|gif|webp)$/i.test(entry.name)
    )
    .map((entry) => ({
      name: entry.name,
      url: `/uploads/pages/${encodeURIComponent(entry.name)}`,
    }))
    .sort((first, second) => first.name.localeCompare(second.name));
}

export { normalizeSlug };
