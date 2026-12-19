
import mongoose from "mongoose";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sanitizeHtml from "sanitize-html";
import PublicFrontMenu from "./frontMenu.model.js";
import {
  FrontMenuType,
  FrontMenuPage,
  FrontMenuModule,
  FrontPublicSettings,
  FrontPublicSlider,
  FrontPublicService,
  FrontPublicNews,
  FrontPublicTestimonial,
  FrontCollegeStat,
  FrontPublicStatistic,
  FrontNotice,
  FrontEvent,
  FrontDepartment,
  FrontGallery,
  FrontExcellence,
  FrontMessage,
  FrontAuthority,
  FrontPublicAcademic,
  FrontPublicModelpapers,
  FrontPublicCircular,
  FrontPublicCircularCategory,
  FrontPublicCircularSection,
  FrontPublicReports,
  FrontPublicReportsCategory,
  FrontPublicDownloads,
  FrontPublicContact,
  FrontPublicContactCategory,
  FrontPublicContactDesignation,
  FrontPublicLocation,
  FrontHomeFeature,
  FrontPublicRTI,
  FrontPublicWhatsNew,
  FrontPublicRulesActs,
  FrontPublicRulesActsCategory,
  FrontPublicAdmitCard,
  FrontPublicStudent,
  FrontPublicTimetable,
  FrontPublicSyllabus,
  FrontPublicResults,
  FrontPublicPhotoCategory,
  FrontPublicImportantLink,
  FrontPublicImportantWebsite,
  FrontPublicSocial,
  FrontPublicFeedback,
  FrontPublicUserManual,
  FrontPublicTender,
  FrontPublicVideo,
  FrontPublicVideoCategory,
  FrontPublicSpecialProject,
  FrontPublicSpecialProjectCategory,
} from "./frontMenuLookup.model.js";
import PortalMaintenance from "../masterManagement/portalMaintenance.model.js";
import Counter from "../menu/counter.model.js";
import { getNextSequence } from "../../utils/counter.util.js";
import { sanitizePageHtml } from "../page/page.service.js";
import {
  decodeLegacyMessageId,
  getLegacyMessageIdConfig,
} from "./legacyMessageId.js";

const COUNTER_NAME = "frontMenuId";
const serverUploadsRoot = fileURLToPath(new URL("../../../uploads/", import.meta.url));
const clientPublicUploadsRoot = fileURLToPath(
  new URL("../../../../client/public/uploads/", import.meta.url)
);

async function addAttachmentAvailability(records) {
  return Promise.all(records.map(async (record) => {
    const attachment = String(record.attachment || "").trim();
    const safeName = path.basename(attachment);
    if (!attachment || safeName !== attachment || safeName === "." || safeName === "..") {
      return {
        ...record,
        id: record.id ?? (record._id ? String(record._id) : undefined),
        attachment_available: false,
      };
    }

    const checks = await Promise.all(
      [serverUploadsRoot, clientPublicUploadsRoot].map(async (root) => {
        try {
          return (await fs.stat(path.join(root, "files", safeName))).isFile();
        } catch (error) {
          if (error.code === "ENOENT") return false;
          throw error;
        }
      })
    );
    return {
      ...record,
      id: record.id ?? (record._id ? String(record._id) : undefined),
      attachment_available: checks.some(Boolean),
    };
  }));
}

async function initializeCounter() {
  const highest = await PublicFrontMenu.findOne()
    .sort({ id: -1 })
    .select({ id: 1 })
    .lean();

  await Counter.findOneAndUpdate(
    { _id: COUNTER_NAME },
    { $max: { sequence_value: Number(highest?.id || 0) } },
    { upsert: true, new: true }
  );
}

const numberValue = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isInteger(number) ? number : fallback;
};

function sanitizeMenuHtml(html) {
  return sanitizeHtml(String(html || ""), {
    allowedTags: [
      "address", "article", "aside", "b", "br", "div", "em", "h1", "h2",
      "h3", "h4", "h5", "h6", "hr", "i", "img", "li", "nav", "ol", "p",
      "section", "span", "strong", "table", "tbody", "td", "th", "thead",
      "tr", "ul", "a",
    ],
    allowedAttributes: {
      "*": ["class", "id", "title", "role", "aria-label", "aria-hidden"],
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "width", "height", "loading"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
  });
}

function validateMenu(data) {
  const errors = [];
  const location = numberValue(data.type_id ?? data.menu_type_id, -1);
  const contentType = numberValue(data.page_module_link, -1);
  const tab = numberValue(data.tab_same_new, -1);
  const userType = numberValue(data.user_type, -1);
  const position = numberValue(data.menu_position, 0);

  if (![1, 2, 3].includes(location)) errors.push("Please select a valid Menu Location.");
  if (![1, 2, 3, 4].includes(contentType)) errors.push("Please select a valid Menu Type.");

  if (!String(data.title_hi || "").trim() || String(data.title_hi).trim().length > 150) {
    errors.push("Hindi Menu Title is required and must not exceed 150 characters.");
  }

  if (!String(data.title_en || "").trim() || String(data.title_en).trim().length > 150) {
    errors.push("English Menu Title is required and must not exceed 150 characters.");
  }

  if (![1, 2].includes(tab)) errors.push("Please select a valid URL Open In option.");
  if (![0, 1, 2, 3, 4, 5].includes(userType)) errors.push("Please select a valid User Type.");

  if (String(data.icon_class || "").length > 40) {
    errors.push("Icon Class must not exceed 40 characters.");
  }

  if (![0, 1, 2].includes(position)) {
    errors.push("Please select a valid Menu Position.");
  }

  if ([1, 2].includes(contentType)) {
    const selectedId = numberValue(data.page_module_id ?? (contentType === 1 ? data.page_id : data.module_id), 0);
    if (selectedId <= 0) errors.push("Please select a Page or Module.");
  }

  if (contentType === 3) {
    const url = String(data.custom_url ?? data.page_url ?? "").trim();
    if (!url || url.length > 255) errors.push("URL is required and must not exceed 255 characters.");
    if (/^(javascript|data|vbscript):/i.test(url)) {
      errors.push("The custom URL uses an unsafe protocol.");
    }
  }

  if (contentType === 4 && !String(data.html_block || "").trim()) {
    errors.push("HTML content is required.");
  }

  return errors;
}

function normalizeMenu(data) {
  const contentType = numberValue(data.page_module_link);
  const selectedId = numberValue(data.page_module_id);

  return {
    type_id: numberValue(data.type_id ?? data.menu_type_id),
    page_module_link: contentType,
    page_id: contentType === 1 ? (selectedId || numberValue(data.page_id)) : 0,
    module_id: contentType === 2 ? (selectedId || numberValue(data.module_id)) : 0,
    custom_url: contentType === 3
      ? String(data.custom_url ?? data.page_url ?? "").trim()
      : "",
    html_block: contentType === 4
      ? sanitizeMenuHtml(data.html_block)
      : "",
    title_hi: String(data.title_hi || "").trim(),
    title_en: String(data.title_en || "").trim(),
    icon_class: String(data.icon_class || "").trim(),
    menu_position: numberValue(data.menu_position, 0),
    tab_same_new: numberValue(data.tab_same_new, 1),
    mega_menu: data.mega_menu ? 1 : 0,
    user_type: numberValue(data.user_type),
  };
}

async function validateMenuTarget(data, existing = null) {
  const contentType = numberValue(data.page_module_link, -1);
  if (![1, 2].includes(contentType)) return;

  const targetId = numberValue(
    data.page_module_id ??
      (contentType === 1 ? data.page_id : data.module_id),
    0
  );
  const targetModel = contentType === 1 ? FrontMenuPage : FrontMenuModule;
  const targetKey = contentType === 1 ? "page_id" : "module_id";
  const targetFilter = contentType === 1
    ? { [targetKey]: targetId, page_status: 1, is_delete: 0 }
    : { [targetKey]: targetId };

  if (await targetModel.exists(targetFilter)) return;

  const previousTargetId = existing
    ? numberValue(contentType === 1 ? existing.page_id : existing.module_id)
    : 0;
  if (
    existing &&
    Number(existing.page_module_link) === contentType &&
    previousTargetId === targetId
  ) {
    return;
  }

  const targetName = contentType === 1 ? "Page" : "Module";
  const error = new Error(
    `The selected ${targetName} is unavailable. Choose an existing ${targetName.toLowerCase()}.`
  );
  error.statusCode = 400;
  throw error;
}

function validateHierarchyReference(flattened, existingParentById) {
  const byId = new Map(flattened.map((item) => [item.id, item.parent_id]));
  for (const [id, parentId] of byId) {
    if (parentId === id) {
      const error = new Error("A menu cannot be its own parent.");
      error.statusCode = 400;
      throw error;
    }
    if (
      parentId !== 0 &&
      !byId.has(parentId) &&
      existingParentById.get(id) !== parentId
    ) {
      const error = new Error("One or more parent menu records could not be found.");
      error.statusCode = 400;
      throw error;
    }
  }

  for (const [id] of byId) {
    let current = id;
    const visited = new Set();
    while (current !== 0) {
      if (visited.has(current)) {
        const error = new Error("Circular menu relationships are not allowed.");
        error.statusCode = 400;
        throw error;
      }
      visited.add(current);
      const parentId = byId.get(current);
      if (parentId === undefined) break;
      current = parentId;
    }
  }
}

export async function getFrontMenuOptions() {
  const [locations, pages, modules] = await Promise.all([
    FrontMenuType.find({})
      .sort({ menu_type_id: 1 })
      .lean(),

    FrontMenuPage.find({ page_status: 1, is_delete: 0 })
      .select({ page_id: 1, page_url: 1, page_title_en: 1, page_title_hi: 1 })
      .sort({ page_url: 1 })
      .lean(),

    FrontMenuModule.find({})
      .select({ module_id: 1, module_name: 1, module_url: 1 })
      .sort({ module_url: 1 })
      .lean(),
  ]);

  return { locations, pages, modules };
}

export async function listFrontMenus(typeId) {
  const filter = {};
  if (typeId !== undefined && typeId !== null && typeId !== "") {
    const location = numberValue(typeId, -1);
    if (![1, 2, 3].includes(location)) {
      throw new Error("Invalid Menu Location.");
    }
    filter.type_id = location;
  }

  const [menus, locations] = await Promise.all([
    PublicFrontMenu.find(filter).sort({ menu_order: 1, id: 1 }).lean(),
    FrontMenuType.find({}).sort({ menu_type_id: 1 }).lean(),
  ]);

  const locationMap = new Map(
    locations.map((item) => [Number(item.menu_type_id), item.menu_type_title])
  );

  return menus.map((menu) => ({
    ...menu,
    menu_type_title: locationMap.get(Number(menu.type_id)) || "",
  }));
}

export async function getFrontMenuById(id) {
  const menu = await PublicFrontMenu.findOne({ id: numberValue(id, -1) }).lean();
  if (!menu) throw new Error("Front Menu record not found.");
  return menu;
}

export async function getPublicFrontMenus(location) {
  const locationId = numberValue(location, -1);
  if (![1, 2, 3].includes(locationId)) {
    const error = new Error("Invalid Menu Location.");
    error.statusCode = 400;
    throw error;
  }

  const [menus, modules, pages] = await Promise.all([
    PublicFrontMenu.find({ type_id: locationId }).sort({ menu_order: 1, id: 1 }).lean(),
    FrontMenuModule.find({}).select({ module_id: 1, module_url: 1 }).lean(),
    FrontMenuPage.find({
      page_status: 1,
      is_delete: 0,
    })
      .select({ page_id: 1, page_url: 1, pre_url: 1 })
      .lean(),
  ]);

  const moduleMap = new Map(modules.map((item) => [Number(item.module_id), item.module_url]));
  const pageMap = new Map(pages.map((item) => [
    Number(item.page_id),
    item.pre_url ? `${String(item.pre_url).replace(/\/+$/, "")}/${item.page_url}` : item.page_url,
  ]));

  const allowedTypes = new Set([0, 4]);
  return menus
    .filter((menu) => allowedTypes.has(Number(menu.user_type)))
    .map((menu) => ({
      ...menu,
      html_block: menu.page_module_link === 4
        ? sanitizeMenuHtml(menu.html_block)
        : "",
      resolved_url:
        menu.page_module_link === 1
          ? pageMap.get(Number(menu.page_id)) || null
          : menu.page_module_link === 2
            ? moduleMap.get(Number(menu.module_id)) || null
            : menu.page_module_link === 3
              ? menu.custom_url
              : null,
    }));
}

export async function getPublicPage(slug) {
  const normalizedSlug = String(slug || "").trim().replace(/^\/+|\/+$/g, "");
  if (!normalizedSlug) {
    const error = new Error("Page not found.");
    error.statusCode = 404;
    throw error;
  }

  const page = await FrontMenuPage.findOne({
    page_url: normalizedSlug,
    page_status: 1,
    is_delete: 0,
  }).lean();

  if (!page) {
    const error = new Error("Page not found.");
    error.statusCode = 404;
    throw error;
  }

  const settings = await FrontPublicSettings.findOne({ id: 1 }).lean();
  return {
    ...page,
    page_description_hi: sanitizePageHtml(page.page_description_hi),
    page_description_en: sanitizePageHtml(page.page_description_en),
    settings: settings || null,
  };
}

export async function getPublicService(id) {
  const serviceId = Number(id);
  if (!Number.isSafeInteger(serviceId) || serviceId <= 0) {
    const error = new Error("Service not found.");
    error.statusCode = 404;
    throw error;
  }

  const service = await FrontPublicService.findOne({
    id: serviceId,
    status: 1,
    is_delete: 0,
  })
    .select({
      _id: 0,
      id: 1,
      title_en: 1,
      title_hi: 1,
      description_en: 1,
      description_hi: 1,
      link: 1,
    })
    .lean();
  if (!service) {
    const error = new Error("Service not found.");
    error.statusCode = 404;
    throw error;
  }

  return {
    ...service,
    description_en: sanitizePageHtml(service.description_en),
    description_hi: sanitizePageHtml(service.description_hi),
  };
}

export async function getPublicEvent(id) {
  const eventId = Number(id);
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    const error = new Error("Event not found.");
    error.statusCode = 404;
    throw error;
  }

  const event = await FrontEvent.findOne({
    id: eventId,
    status: 1,
    is_delete: 0,
    is_archive: 0,
  }).lean();
  if (!event) {
    const error = new Error("Event not found.");
    error.statusCode = 404;
    throw error;
  }

  return sanitizeEventDescriptions([event])[0];
}

function normalizePublicPath(path) {
  return String(path || "").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
}

function safeModuleLink(value) {
  const text = String(value || "").trim();
  if (
    !text ||
    text.startsWith("//") ||
    (/^[a-z][a-z\d+.-]*:/i.test(text) && !/^https?:\/\//i.test(text))
  ) {
    return "";
  }
  if (/^https?:\/\//i.test(text)) {
    try {
      const url = new URL(text);
      return ["http:", "https:"].includes(url.protocol) ? text : "";
    } catch {
      return "";
    }
  }
  return text.startsWith("/") || text.startsWith("#") ||
    /^[a-z\d._~/-]+(?:[?#][a-z\d._~!$&'()*+,;=:@%/-]*)?$/i.test(text)
    ? text
    : "";
}

function sanitizeModuleLinks(records) {
  return records.map((record) => ({ ...record, url: safeModuleLink(record.url) }));
}

export function sanitizeSocialLinks(records) {
  return records
    .map((record) => ({
      ...record,
      link: safeModuleLink(record.link),
    }))
    .filter((record) => /^https?:\/\//i.test(record.link));
}

function isPrivateModulePath(path) {
  return /^(?:user)(?:\/|$)/i.test(normalizePublicPath(path));
}

async function getActiveModuleRecords(model, sort = { order_preference: 1, id: 1 }) {
  return model.find({ status: 1, is_delete: 0 }).sort(sort).lean();
}

async function getCurrentAndArchivedModuleRecords(model) {
  const today = startOfIndiaDay();
  const baseFilter = { status: 1, is_delete: 0 };
  const [records, archivedRecords] = await Promise.all([
    model.find({ ...baseFilter, archive_exp_date: { $gte: today } })
      .sort({ order_preference: 1, id: 1 })
      .lean(),
    model.find({ ...baseFilter, archive_exp_date: { $lt: today } })
      .sort({ order_preference: 1, id: 1 })
      .lean(),
  ]);
  return { records, archivedRecords };
}

function startOfIndiaDay(value = new Date()) {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
  return new Date(`${date}T00:00:00+05:30`);
}

function endOfTodayInIndia() {
  return new Date(startOfIndiaDay().getTime() + 24 * 60 * 60 * 1000);
}

function sanitizeEventDescriptions(records) {
  return records.map((record) => ({
    ...record,
    description_hi: sanitizePageHtml(record.description_hi),
    description_en: sanitizePageHtml(record.description_en),
  }));
}

function publicFeedbackError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function normalizePublicFeedbackText(value, label, maxLength, {
  required = true,
  alphaNumericSpaces = false,
} = {}) {
  const text = String(value ?? "").trim();
  if (required && !text) throw publicFeedbackError(`${label} is required.`);
  if (text.length > maxLength) {
    throw publicFeedbackError(`${label} cannot exceed ${maxLength} characters.`);
  }
  if (alphaNumericSpaces && text && !/^[A-Za-z0-9 ]+$/.test(text)) {
    throw publicFeedbackError(`${label} can contain only letters, numbers, and spaces.`);
  }
  return text;
}

export async function createPublicFeedback(input = {}) {
  const name = normalizePublicFeedbackText(
    input.name,
    "Name",
    100,
    { alphaNumericSpaces: true }
  ).replace(/\b[a-z]/gi, (letter) => letter.toUpperCase());
  const email = normalizePublicFeedbackText(input.email, "Email", 100)
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw publicFeedbackError("Please enter a valid email address.");
  }
  const mobile = normalizePublicFeedbackText(input.mobile, "Mobile", 10);
  if (!/^\d{10}$/.test(mobile)) {
    throw publicFeedbackError("Mobile number must contain exactly 10 digits.");
  }
  const subject = normalizePublicFeedbackText(
    input.subject,
    "Subject",
    255,
    { alphaNumericSpaces: true }
  );
  const message = normalizePublicFeedbackText(input.message, "Message", 500);
  const sanitizedMessage = sanitizeHtml(message, {
    allowedTags: ["strong"],
    allowedAttributes: {},
  });
  const now = new Date();
  const highestFeedback = await FrontPublicFeedback.findOne()
    .sort({ feedback_id: -1 })
    .select({ feedback_id: 1 })
    .lean();
  await Counter.findOneAndUpdate(
    { _id: "feedbackId" },
    { $max: { sequence_value: Number(highestFeedback?.feedback_id || 0) } },
    { upsert: true }
  );
  const feedbackId = await getNextSequence("feedbackId");

  await FrontPublicFeedback.create({
    feedback_id: feedbackId,
    feedback_name: name,
    feedback_email: email,
    feedback_mobile: mobile,
    feedback_subject: subject,
    feedback_message: sanitizedMessage,
    feedback_type: 1,
    feedback_date: now,
    feedback_status: 1,
    added_date: now,
    edit_date: now,
  });

  return { feedback_id: feedbackId };
}

export async function getPublicModuleContent(modulePath) {
  const key = normalizePublicPath(modulePath).toLowerCase();
  const categoryFilter = { cat_status: 1, is_delete: 0 };

  if (key === "academic") {
    return getCurrentAndArchivedModuleRecords(FrontPublicAcademic);
  }

  if (["student", "student-corner", "studentcorner"].includes(key)) {
    return getCurrentAndArchivedModuleRecords(FrontPublicStudent);
  }
  if (["timetable", "time-table"].includes(key)) {
    return getCurrentAndArchivedModuleRecords(FrontPublicTimetable);
  }
  if (key === "syllabus") {
    return getCurrentAndArchivedModuleRecords(FrontPublicSyllabus);
  }
  if (key === "results") {
    return getCurrentAndArchivedModuleRecords(FrontPublicResults);
  }
  if (["modelpapers", "model-papers"].includes(key)) {
    return getCurrentAndArchivedModuleRecords(FrontPublicModelpapers);
  }

  if (["examinationservices", "examination-services"].includes(key)) {
    return {
      records: await getActiveModuleRecords(FrontExcellence, {
        sort_order: 1,
        id: 1,
      }),
    };
  }

  if (["importantdates", "important-dates"].includes(key)) {
    return {
      records: await getActiveModuleRecords(FrontHomeFeature, {
        sort_order: 1,
        id: 1,
      }),
    };
  }

  if (key === "statistics") {
    return {
      records: await getActiveModuleRecords(FrontPublicStatistic, {
        sort_order: 1,
        id: 1,
      }),
    };
  }

  if (["news", "newsdetails", "news-details"].includes(key)) {
    const today = startOfIndiaDay();
    const currentFilter = {
      status: 1,
      is_delete: 0,
      archive_exp_date: { $gte: today },
    };
    const archiveFilter = {
      status: 1,
      is_delete: 0,
      archive_exp_date: { $lt: today },
    };
    if (key !== "news") {
      const publishFilter = { publishdateext: { $lt: endOfTodayInIndia() } };
      Object.assign(currentFilter, publishFilter);
      Object.assign(archiveFilter, publishFilter);
    }
    const [records, archivedRecords] = await Promise.all([
      FrontPublicNews.find(currentFilter)
        .sort({ order_preference: 1, id: 1 })
        .lean(),
      FrontPublicNews.find(archiveFilter)
        .sort({ order_preference: 1, title_en: 1 })
        .lean(),
    ]);
    return {
      records: sanitizeEventDescriptions(records),
      archivedRecords: sanitizeEventDescriptions(archivedRecords),
    };
  }

  if (key === "whats-new") {
    const today = startOfIndiaDay();
    const [records, archivedRecords] = await Promise.all([
      FrontPublicWhatsNew.find({
        status: 1,
        is_delete: 0,
        archive_exp_date: { $gte: today },
      }).sort({ order_preference: 1, id: 1 }).lean(),
      FrontPublicWhatsNew.find({
        status: 1,
        is_delete: 0,
        archive_exp_date: { $lt: today },
      }).sort({ order_preference: 1, title_en: 1 }).lean(),
    ]);
    return { records, archivedRecords };
  }

  if (["message-board", "messageboard", "message"].includes(key)) {
    return { records: await getActiveModuleRecords(FrontMessage, { id: 1 }) };
  }

  if (["user-manual", "usermanual", "helpdesk"].includes(key)) {
    const records = await FrontPublicUserManual.find({ status: 1 })
      .sort({ order_preference: 1, id: 1 })
      .lean();
    return {
      records: sanitizeModuleLinks(records),
    };
  }

  if (key === "circular") {
    const [allRecords, categories, sections] = await Promise.all([
      FrontPublicCircular.find({
        status: 1,
        is_delete: 0,
        publishdateext: { $lt: endOfTodayInIndia() },
      }).sort({ order_preference: 1, title_en: 1 }).lean(),
      FrontPublicCircularCategory.find(categoryFilter).sort({ cat_id: 1 }).lean(),
      FrontPublicCircularSection.find(categoryFilter).sort({ cat_id: 1 }).lean(),
    ]);
    const today = startOfIndiaDay();
    const categoryById = new Map(categories.map((item) => [Number(item.cat_id), item]));
    const records = allRecords.map((record) => ({
      ...record,
      category: categoryById.get(Number(record.cat_id)) || null,
    }));
    return {
      records: await addAttachmentAvailability(
        records.filter((record) => !record.archive_exp_date || new Date(record.archive_exp_date) >= today)
      ),
      archivedRecords: await addAttachmentAvailability(
        records.filter((record) => record.archive_exp_date && new Date(record.archive_exp_date) < today)
      ),
      categories,
      sections,
    };
  }

  if (key === "reports") {
    const [allRecords, categories] = await Promise.all([
      FrontPublicReports.find({
        status: 1,
        is_delete: 0,
        publishdateext: { $lt: endOfTodayInIndia() },
      }).sort({ cat_id: 1, order_preference: 1, id: 1 }).lean(),
      FrontPublicReportsCategory.find(categoryFilter).sort({ cat_id: 1 }).lean(),
    ]);
    const categoryById = new Map(categories.map((item) => [Number(item.cat_id), item]));
    return {
      records: await addAttachmentAvailability(allRecords.map((record) => ({
          ...record,
          category: categoryById.get(Number(record.cat_id)) || null,
        }))),
      categories,
    };
  }

  if (["downloads", "download"].includes(key)) {
    const { records, archivedRecords } =
      await getCurrentAndArchivedModuleRecords(FrontPublicDownloads);
    return {
      records: await addAttachmentAvailability(records),
      archivedRecords: await addAttachmentAvailability(archivedRecords),
    };
  }

  if (key === "rti") {
    const records = await getActiveModuleRecords(FrontPublicRTI);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const archivedRecords = [];
    const currentRecords = [];

    records.forEach((record) => {
      const expiry = record.archive_exp_date
        ? new Date(record.archive_exp_date)
        : null;
      if (expiry) expiry.setHours(23, 59, 59, 999);
      (expiry && expiry < today ? archivedRecords : currentRecords).push(record);
    });

    return { records: currentRecords, archivedRecords };
  }

  if (["rulesacts", "actsrules", "acts", "rules"].includes(key)) {
    const [records, categories] = await Promise.all([
      FrontPublicRulesActs.find({
        status: 1,
        is_delete: 0,
        publishdateext: { $lt: endOfTodayInIndia() },
      }).sort({ order_preference: 1, id: 1 }).lean(),
      FrontPublicRulesActsCategory.find(categoryFilter).sort({ cat_id: 1 }).lean(),
    ]);
    const categoryById = new Map(
      categories.map((item) => [Number(item.cat_id), item])
    );
    return {
      records: records.map((record) => ({
        ...record,
        category: categoryById.get(Number(record.cat_id)) || null,
      })),
      categories,
    };
  }

  if (["admitcard", "admit-card"].includes(key)) {
    const today = startOfIndiaDay();
    const baseFilter = { status: 1, is_delete: 0 };
    const [records, archivedRecords] = await Promise.all([
      FrontPublicAdmitCard.find({
        ...baseFilter,
        archive_exp_date: { $gte: today },
      }).sort({ order_preference: 1, id: 1 }).lean(),
      FrontPublicAdmitCard.find({
        ...baseFilter,
        archive_exp_date: { $lt: today },
      }).sort({ order_preference: 1, id: 1 }).lean(),
    ]);
    return {
      records: await addAttachmentAvailability(records),
      archivedRecords: await addAttachmentAvailability(archivedRecords),
    };
  }

  if (key === "whoswho" || key === "contact-us") {
    const [records, categories, designations, locations] = await Promise.all([
      getActiveModuleRecords(FrontPublicContact),
      FrontPublicContactCategory.find(categoryFilter).sort({ cat_id: 1 }).lean(),
      FrontPublicContactDesignation.find({
        status: { $in: [1, "1"] },
        is_delete: 0,
      })
        .sort({ cat_id: 1, d_id: 1 })
        .lean(),
      FrontPublicLocation.find({ status: 1, is_delete: 0 })
        .sort({ id: 1 })
        .lean(),
    ]);
    const categoryById = new Map(
      categories.map((item) => [Number(item.cat_id), item])
    );
    const designationById = new Map(
      designations.map((item) => [Number(item.d_id), item])
    );
    const locationById = new Map(
      locations.map((item) => [Number(item.id), item])
    );

    return {
      records: records.map((record) => ({
        ...record,
        category: categoryById.get(Number(record.cat_id)) || null,
        designation: designationById.get(Number(record.d_id)) || null,
        location_detail: locationById.get(Number(record.location)) || null,
      })),
      categories,
      designations,
      locations,
    };
  }

  if (key === "photo-gallery") {
    const [records, categories] = await Promise.all([
      getActiveModuleRecords(FrontGallery, { order_preference: 1, id: -1 }),
      FrontPublicPhotoCategory.find(categoryFilter).sort({ cat_id: 1 }).lean(),
    ]);
    const categoryById = new Map(
      categories.map((item) => [Number(item.cat_id), item])
    );
    const categoryStats = new Map();
    for (const record of records) {
      const catId = Number(record.cat_id);
      if (!categoryById.has(catId)) continue;
      const current = categoryStats.get(catId) || {
        total_photos: 0,
        attachment: "",
      };
      current.total_photos += 1;
      if (!current.attachment) current.attachment = record.attachment || "";
      categoryStats.set(catId, current);
    }
    return {
      records: records.map((record) => ({
        ...record,
        category: categoryById.get(Number(record.cat_id)) || null,
      })),
      categories: categories.map((category) => ({
        ...category,
        ...(categoryStats.get(Number(category.cat_id)) || {
          total_photos: 0,
          attachment: "",
        }),
      })),
    };
  }

  if (key === "events") {
    const today = startOfIndiaDay();
    const [records, archivedRecords] = await Promise.all([
      FrontEvent.find({
        status: 1,
        is_delete: 0,
        is_archive: 0,
      }).sort({ order_preference: 1, title_en: 1, id: 1 }).lean(),
      FrontEvent.find({
        status: 1,
        is_delete: 0,
        archive_exp_date: { $lt: today },
      }).sort({ order_preference: 1, title_en: 1, id: 1 }).lean(),
    ]);
    return {
      records: sanitizeEventDescriptions(records),
      archivedRecords: sanitizeEventDescriptions(archivedRecords),
    };
  }

  if (["noticeboard", "notice-board", "notice_board", "notices"].includes(key)) {
    const today = startOfIndiaDay();
    const tomorrow = endOfTodayInIndia();
    const visibleFilter = {
      status: 1,
      is_delete: 0,
      publish_date: { $lt: tomorrow },
    };
    const [records, archivedRecords] = await Promise.all([
      FrontNotice.find({
        ...visibleFilter,
        archive_exp_date: { $gte: today },
      }).sort({ order_preference: 1, id: 1 }).lean(),
      FrontNotice.find({
        ...visibleFilter,
        archive_exp_date: { $lt: today },
      }).sort({ added_date: -1, id: -1 }).lean(),
    ]);
    return { records, archivedRecords };
  }

  if (key === "services" || key === "service") {
    return {
      records: await FrontPublicService.find({
        status: 1,
        is_delete: 0,
      }).sort({ order_preference: 1, id: 1 }).lean(),
    };
  }

  if (["importantlinks", "important-links", "importantlink"].includes(key)) {
    return {
      records: sanitizeModuleLinks(await getActiveModuleRecords(FrontPublicImportantLink)),
    };
  }

  if (["importantwebsites", "important-websites", "impwebsites"].includes(key)) {
    return {
      records: sanitizeModuleLinks(await getActiveModuleRecords(FrontPublicImportantWebsite)),
    };
  }

  if (key === "tender") {
    const today = startOfIndiaDay();
    const publishCutoff = endOfTodayInIndia();
    const [records, archivedRecords] = await Promise.all([
      FrontPublicTender.find({
        status: 1,
        is_delete: 0,
        archive_exp_date: { $gte: today },
        publishdateext: { $lt: publishCutoff },
      }).sort({ order_preference: 1, id: -1 }).lean(),
      FrontPublicTender.find({
        status: 1,
        is_delete: 0,
        archive_exp_date: { $lt: today },
        publishdateext: { $lt: publishCutoff },
      }).sort({ order_preference: 1, id: -1 }).lean(),
    ]);
    return { records, archivedRecords };
  }

  if (key === "video") {
    const [records, categories] = await Promise.all([
      getActiveModuleRecords(FrontPublicVideo, { order_preference: 1, id: -1 }),
      FrontPublicVideoCategory.find(categoryFilter).sort({ cat_id: -1 }).lean(),
    ]);
    return {
      records,
      categories: categories.map((category) => ({
        ...category,
        total_videos: records.filter((record) => Number(record.cat_id) === Number(category.cat_id)).length,
      })),
    };
  }

  if (key === "purposeofconstruction") {
    const [records, categories] = await Promise.all([
      getActiveModuleRecords(FrontPublicSpecialProject),
      FrontPublicSpecialProjectCategory.find(categoryFilter).sort({ cat_id: 1 }).lean(),
    ]);
    return { records, categories };
  }

  if (key === "explore-departments") {
    return {
      records: await FrontDepartment.find({
        status: 1,
        is_delete: 0,
        is_archive: 0,
      }).sort({ order_preference: 1, id: 1 }).lean(),
    };
  }

  if (key === "sitemap") {
    const [records, pages] = await Promise.all([
      PublicFrontMenu.find({
        type_id: { $in: [1, 2, 3] },
        user_type: { $in: [0, 4] },
      }).sort({ type_id: 1, menu_order: 1, id: 1 }).lean(),
      FrontMenuPage.find({ page_status: 1, is_delete: 0 })
        .sort({ page_url: 1 })
        .lean(),
    ]);
    return { records, pages };
  }

  return { records: [] };
}

export async function getPublicModuleRecord(modulePath, id) {
  const key = normalizePublicPath(modulePath).toLowerCase();
  const isMessageBoard = ["message-board", "messageboard", "message"].includes(key);
  const isExploreDepartments = ["explore-departments", "departments"].includes(key);
  const isWhatsNew = key === "whats-new";
  const rawId = String(id || "").trim();
  let recordId = Number(rawId);
  const isObjectId = mongoose.Types.ObjectId.isValid(rawId);
  if (
    (!Number.isSafeInteger(recordId) || recordId < 1) &&
    (isMessageBoard || isExploreDepartments)
  ) {
    const config = getLegacyMessageIdConfig();
    if (!config) {
      const error = new Error("Legacy Message Board links are not configured.");
      error.statusCode = 503;
      throw error;
    }
    recordId = decodeLegacyMessageId(id, config);
  }
  const hasNumericId = Number.isSafeInteger(recordId) && recordId >= 1;
  if (!hasNumericId && !(isWhatsNew && isObjectId)) {
    const error = new Error("Public record not found.");
    error.statusCode = 404;
    throw error;
  }

  const record = isWhatsNew
    ? await FrontPublicWhatsNew.findOne({
      ...(hasNumericId
        ? { id: recordId }
        : { _id: new mongoose.Types.ObjectId(rawId) }),
      status: 1,
      is_delete: 0,
      is_archive: 0,
    }).lean()
    : isMessageBoard
      ? await FrontMessage.findOne({
        id: recordId,
        status: 1,
        is_delete: 0,
      }).lean()
      : isExploreDepartments
        ? await FrontDepartment.findOne({
          id: recordId,
          status: 1,
          is_delete: 0,
          is_archive: 0,
        }).lean()
      : null;
  if (!record) {
    const error = new Error("Public record not found.");
    error.statusCode = 404;
    throw error;
  }
  return isMessageBoard
    ? {
      ...record,
      message_hi: sanitizePageHtml(record.message_hi),
      message_en: sanitizePageHtml(record.message_en),
    }
    : record;
}

export async function getPublicModule(slug) {
  const normalizedSlug = normalizePublicPath(slug);
  if (!normalizedSlug || isPrivateModulePath(normalizedSlug)) {
    const error = new Error("Public module not found.");
    error.statusCode = 404;
    throw error;
  }

  const modules = await FrontMenuModule.find({})
    .select({ module_id: 1, module_name: 1, module_url: 1 })
    .lean();
  let module = modules.find(
    (item) => normalizePublicPath(item.module_url).toLowerCase() === normalizedSlug.toLowerCase()
  );

  let aliasMenu = null;
  if (!module) {
    const customMenus = await PublicFrontMenu.find({
      page_module_link: 3,
      user_type: { $in: [0, 4] },
    })
      .select({ title_en: 1, title_hi: 1, custom_url: 1 })
      .lean();
    aliasMenu = customMenus.find(
      (item) => normalizePublicPath(item.custom_url).toLowerCase() === normalizedSlug.toLowerCase()
    );
    const slugKey = normalizedSlug.toLowerCase();
    const publicModuleFallbacks = {
      "examination-services": {
        module_name: "Examination Services",
        module_url: "Examinationservices",
      },
      examinationservices: {
        module_name: "Examination Services",
        module_url: "Examinationservices",
      },
      "important-dates": {
        module_name: "Important Dates",
        module_url: "Importantdates",
      },
      importantdates: {
        module_name: "Important Dates",
        module_url: "Importantdates",
      },
      statistics: {
        module_name: "Statistics",
        module_url: "Statistics",
      },
      news: {
        module_name: "News",
        module_url: "News",
      },
      "news-details": {
        module_name: "News",
        module_url: "news-details",
      },
      newsdetails: {
        module_name: "News",
        module_url: "news-details",
      },
      "whats-new": {
        module_name: "What's New",
        module_url: "whats-new",
      },
      "message-board": {
        module_name: "Message Board",
        module_url: "message-board",
      },
      messageboard: {
        module_name: "Message Board",
        module_url: "message-board",
      },
      message: {
        module_name: "Message Board",
        module_url: "message-board",
      },
      "important-links": {
        module_name: "Important Links",
        module_url: "ImportantLinks",
      },
      importantlinks: {
        module_name: "Important Links",
        module_url: "ImportantLinks",
      },
      "important-websites": {
        module_name: "Important Websites",
        module_url: "ImportantWebsites",
      },
      importantwebsites: {
        module_name: "Important Websites",
        module_url: "ImportantWebsites",
      },
      "user-manual": {
        module_name: "User Manual",
        module_url: "user-manual",
      },
      usermanual: {
        module_name: "User Manual",
        module_url: "user-manual",
      },
      helpdesk: {
        module_name: "User Manual",
        module_url: "user-manual",
      },
      rti: {
        module_name: "RTI",
        module_url: "Rti",
      },
      events: {
        module_name: "Events",
        title_hi: "कार्यक्रम",
        module_url: "events",
      },
      service: {
        module_name: "Services",
        title_hi: "सेवाएं",
        module_url: "services",
      },
      services: {
        module_name: "Services",
        title_hi: "सेवाएं",
        module_url: "services",
      },
      "notice-board": {
        module_name: "Notice Board",
        title_hi: "सूचना पट्ट",
        module_url: "notice-board",
      },
      noticeboard: {
        module_name: "Notice Board",
        title_hi: "सूचना पट्ट",
        module_url: "notice-board",
      },
      notice_board: {
        module_name: "Notice Board",
        title_hi: "सूचना पट्ट",
        module_url: "notice-board",
      },
      rules: {
        module_name: "Acts and Rules",
        title_hi: "अधिनियम एवं नियम",
        module_url: "RulesActs",
      },
      rulesacts: {
        module_name: "Acts and Rules",
        title_hi: "अधिनियम एवं नियम",
        module_url: "RulesActs",
      },
      actsrules: {
        module_name: "Acts and Rules",
        title_hi: "अधिनियम एवं नियम",
        module_url: "RulesActs",
      },
      acts: {
        module_name: "Acts and Rules",
        title_hi: "अधिनियम एवं नियम",
        module_url: "RulesActs",
      },
      admitcard: {
        module_name: "Admit Card",
        title_hi: "प्रवेश पत्र",
        module_url: "Admitcard",
      },
      "admit-card": {
        module_name: "Admit Card",
        title_hi: "प्रवेश पत्र",
        module_url: "Admitcard",
      },
      student: {
        module_name: "Student Corner",
        title_hi: "छात्र कॉर्नर",
        module_url: "Student",
      },
      "student-corner": {
        module_name: "Student Corner",
        title_hi: "छात्र कॉर्नर",
        module_url: "Student",
      },
      studentcorner: {
        module_name: "Student Corner",
        title_hi: "छात्र कॉर्नर",
        module_url: "Student",
      },
      timetable: {
        module_name: "Time Table",
        title_hi: "समय सारणी",
        module_url: "Timetable",
      },
      "time-table": {
        module_name: "Time Table",
        title_hi: "समय सारणी",
        module_url: "Timetable",
      },
      syllabus: {
        module_name: "Syllabus",
        title_hi: "पाठ्यक्रम",
        module_url: "Syllabus",
      },
      results: {
        module_name: "Results",
        title_hi: "परीक्षा परिणाम",
        module_url: "Results",
      },
      modelpapers: {
        module_name: "Model Papers",
        title_hi: "मॉडल पेपर्स",
        module_url: "Modelpapers",
      },
      "model-papers": {
        module_name: "Model Papers",
        title_hi: "मॉडल पेपर्स",
        module_url: "Modelpapers",
      },
      video: {
        module_name: "Video Gallery",
        title_hi: "वीडियो गैलरी",
        module_url: "Video",
      },
      "video-gallery": {
        module_name: "Video Gallery",
        title_hi: "वीडियो गैलरी",
        module_url: "Video",
      },
      "photo-gallery": {
        module_name: "Photo Gallery",
        title_hi: "फोटो गैलरी",
        module_url: "photo-gallery",
      },
      reports: {
        module_name: "Reports",
        title_hi: "रिपोर्ट",
        module_url: "reports",
      },
      circular: {
        module_name: "Circular",
        title_hi: "परिपत्र",
        module_url: "circular",
      },
      guidance: {
        module_name: "Circular",
        title_hi: "परिपत्र",
        module_url: "circular",
      },
      downloads: {
        module_name: "Downloads",
        title_hi: "डाउनलोड",
        module_url: "downloads",
      },
      download: {
        module_name: "Downloads",
        title_hi: "डाउनलोड",
        module_url: "downloads",
      },
    };
    if (!aliasMenu && !publicModuleFallbacks[slugKey] && slugKey !== "academic") {
      const error = new Error("Public module not found.");
      error.statusCode = 404;
      throw error;
    }
    module = aliasMenu
      ? {
          module_name: aliasMenu.title_en,
          module_url: normalizedSlug,
          title_hi: aliasMenu.title_hi,
        }
      : publicModuleFallbacks[slugKey]
        ? publicModuleFallbacks[slugKey]
      : {
          module_name: "Academic Calendar",
          module_url: "Academic",
          title_hi: "शैक्षणिक कैलेंडर",
        };
  }

  const moduleUrlKey = normalizePublicPath(module.module_url).toLowerCase();
  if (["rules", "rulesacts", "actsrules", "acts"].includes(moduleUrlKey)) {
    module = {
      ...module,
      title_en: module.title_en || module.module_name || "Acts and Rules",
      title_hi: module.title_hi || "अधिनियम एवं नियम",
    };
  } else if (["admitcard", "admit-card"].includes(moduleUrlKey)) {
    module = {
      ...module,
      title_en: module.title_en || module.module_name || "Admit Card",
      title_hi: module.title_hi || "प्रवेश पत्र",
    };
  }

  const [settings, content] = await Promise.all([
    FrontPublicSettings.findOne({ id: 1 }).lean(),
    getPublicModuleContent(module.module_url),
  ]);

  return {
    ...module,
    settings: settings || null,
    content,
  };
}

export async function resolvePublicRoute(path) {
  const normalizedPath = normalizePublicPath(path);
  if (!normalizedPath || normalizedPath.toLowerCase() === "home") {
    return { destination: "/" };
  }

  const segments = normalizedPath.split("/");
  const lastSegment = segments[segments.length - 1];
  const page = await FrontMenuPage.findOne({
    page_url: lastSegment,
    page_status: 1,
    is_delete: 0,
  }).select({ page_url: 1 }).lean();

  if (page) {
    return { destination: `/page/${encodeURIComponent(page.page_url)}` };
  }

  const modules = await FrontMenuModule.find({})
    .select({ module_url: 1 })
    .lean();
  const module = modules.find(
    (item) =>
      normalizePublicPath(item.module_url).toLowerCase() === normalizedPath.toLowerCase() &&
      !isPrivateModulePath(item.module_url)
  );

  if (module) {
    const modulePath = normalizePublicPath(module.module_url)
      .split("/")
      .map(encodeURIComponent)
      .join("/");
    return { destination: `/module/${modulePath}` };
  }

  const customMenus = await PublicFrontMenu.find({
    page_module_link: 3,
    user_type: { $in: [0, 4] },
  })
    .select({ custom_url: 1 })
    .lean();
  const alias = customMenus.find(
    (item) => normalizePublicPath(item.custom_url).toLowerCase() === normalizedPath.toLowerCase()
  );
  if (alias) {
    const aliasPath = normalizePublicPath(alias.custom_url)
      .split("/")
      .map(encodeURIComponent)
      .join("/");
    return { destination: `/module/${aliasPath}` };
  }

  const moduleAliases = {
    rulesacts: "RulesActs",
    actsrules: "RulesActs",
    acts: "RulesActs",
    admitcard: "Admitcard",
    "admit-card": "Admitcard",
    student: "Student",
    "student-corner": "Student",
    studentcorner: "Student",
    timetable: "Timetable",
    "time-table": "Timetable",
    syllabus: "Syllabus",
    results: "Results",
    academic: "Academic",
    modelpapers: "Modelpapers",
    "model-papers": "Modelpapers",
    video: "Video",
    "video-gallery": "Video",
    "photo-gallery": "photo-gallery",
  };
  const moduleAlias = moduleAliases[normalizedPath.toLowerCase()];
  if (moduleAlias) {
    return { destination: `/module/${encodeURIComponent(moduleAlias)}` };
  }

  const error = new Error("Public page not found.");
  error.statusCode = 404;
  throw error;
}

export async function getPublicSiteData() {
  const today = startOfIndiaDay();
  const tomorrow = endOfTodayInIndia();
  const [
    settings,
    sliders,
    services,
    news,
    testimonials,
    importantWebsites,
    socialLinks,
    collegeStats,
    statistics,
    notices,
    events,
    departments,
    gallery,
    excellence,
    messages,
    authority,
    maintenance,
  ] = await Promise.all([
    FrontPublicSettings.findOne({ id: 1 }).lean(),
    FrontPublicSlider.find({ status: 1, is_delete: 0 })
      .sort({ order_preference: 1, id: 1 })
      .lean(),
    FrontPublicService.find({ status: 1, is_delete: 0 })
      .sort({ order_preference: 1, id: 1 })
      .lean(),
    FrontPublicNews.find({
      status: 1,
      is_delete: 0,
      is_archive: 0,
      archive_exp_date: { $gte: today },
    })
      .sort({ order_preference: 1, id: -1 })
      .limit(3)
      .lean(),
    FrontPublicTestimonial.find({ status: 1, is_delete: 0 })
      .sort({ sort_order: 1 })
      .limit(6)
      .lean(),
    FrontPublicImportantWebsite.find({
      status: 1,
      is_delete: 0,
      is_slide: 1,
      attachment: { $nin: [null, ""] },
    })
      .sort({ order_preference: 1, id: 1 })
      .limit(15)
      .lean(),
    FrontPublicSocial.find({
      link: { $nin: [null, ""] },
    })
      .sort({ id: 1 })
      .lean(),
    FrontCollegeStat.find({ status: 1, is_delete: 0 })
      .sort({ sort_order: 1, id: 1 })
      .lean(),
    FrontPublicStatistic.find({ status: 1, is_delete: 0 })
      .sort({ sort_order: 1, id: 1 })
      .lean(),
    FrontNotice.find({ status: 1, is_delete: 0 })
      .where("publish_date").lt(tomorrow)
      .where("archive_exp_date").gte(today)
      .sort({ publish_date: -1, order_preference: 1 })
      .limit(5)
      .lean(),
    FrontEvent.find({ status: 1, is_delete: 0, is_archive: 0 })
      .sort({ event_start_date: 1, id: 1 })
      .limit(5)
      .lean(),
    FrontDepartment.find({ status: 1, is_delete: 0, is_archive: 0 })
      .sort({ order_preference: 1, id: 1 })
      .limit(3)
      .lean(),
    FrontGallery.find({ status: 1, is_delete: 0 })
      .sort({ order_preference: 1, id: 1 })
      .limit(6)
      .lean(),
    FrontExcellence.find({ status: 1, is_delete: 0 })
      .sort({ sort_order: 1, id: 1 })
      .limit(4)
      .lean(),
    FrontMessage.find({ status: 1, is_delete: 0 })
      .sort({ id: 1 })
      .lean(),
    FrontAuthority.find({ cat_status: 1, is_delete: 0 })
      .sort({ cat_id: 1 })
      .lean(),
    PortalMaintenance.findOne({})
      .sort({ id: -1 })
      .lean(),
  ]);

  return {
    settings: settings
      ? {
          ...settings,
          address_hi: sanitizePageHtml(settings.address_hi),
          address_en: sanitizePageHtml(settings.address_en),
        }
      : null,
    sliders,
    services,
    news,
    testimonials,
    importantWebsites: sanitizeModuleLinks(importantWebsites),
    socialLinks: sanitizeSocialLinks(socialLinks),
    collegeStats,
    statistics,
    notices,
    events,
    departments,
    gallery,
    excellence,
    messages,
    authority,
    maintenance: {
      isUnderMaintenance: Number(maintenance?.maintenance_status) === 1,
    },
  };
}

export async function createFrontMenu(data, userId) {
  const errors = validateMenu(data);
  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.statusCode = 400;
    throw error;
  }

  const normalized = normalizeMenu(data);
  await validateMenuTarget(data);
  const maxOrder = await PublicFrontMenu.find({ type_id: normalized.type_id })
    .sort({ menu_order: -1 })
    .select({ menu_order: 1 })
    .limit(1)
    .lean();

  await initializeCounter();
  const id = await getNextSequence(COUNTER_NAME);

  const now = new Date();
  const parentId = numberValue(data.parent_id, 0);
  if (parentId !== 0) {
    const parent = await PublicFrontMenu.findOne({ id: parentId }).lean();
    if (!parent) throw new Error("The selected parent menu could not be found.");
    if (Number(parent.type_id) !== normalized.type_id) {
      throw new Error("The parent menu must be in the same Menu Location.");
    }
  }

  const document = {
    id,
    ...normalized,
    parent_id: parentId,
    menu_order: numberValue(data.menu_order, Number(maxOrder[0]?.menu_order || 0) + 1),
    added_date: now,
    added_by: Number(userId) || 0,
    edit_date: now,
    edit_by: 0,
  };

  await PublicFrontMenu.create(document);
  return document;
}

export async function updateFrontMenu(id, data, userId) {
  const numericId = numberValue(id, -1);
  const existing = await PublicFrontMenu.findOne({ id: numericId });

  if (!existing) throw new Error("Front Menu record not found.");

  const errors = validateMenu(data);
  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.statusCode = 400;
    throw error;
  }

  const normalized = normalizeMenu(data);
  await validateMenuTarget(data, existing);
  const parentId = numberValue(data.parent_id, Number(existing.parent_id || 0));
  if (parentId !== 0) {
    if (parentId === numericId) {
      throw new Error("A menu cannot be its own parent.");
    }
    const parent = await PublicFrontMenu.findOne({ id: parentId }).lean();
    if (!parent) {
      if (parentId !== Number(existing.parent_id || 0)) {
        throw new Error("The selected parent menu could not be found.");
      }
    } else {
      if (Number(parent.type_id) !== normalized.type_id) {
        throw new Error("The parent menu must be in the same Menu Location.");
      }
      const allMenus = await PublicFrontMenu.find({})
        .select({ id: 1, parent_id: 1 })
        .lean();
      const children = new Map();
      allMenus.forEach((item) => {
        const parentOfItem = Number(item.parent_id || 0);
        if (!children.has(parentOfItem)) children.set(parentOfItem, []);
        children.get(parentOfItem).push(Number(item.id));
      });
      const descendants = new Set();
      const collect = (currentId) => {
        if (descendants.has(currentId)) return;
        descendants.add(currentId);
        (children.get(currentId) || []).forEach(collect);
      };
      collect(numericId);
      if (
        descendants.has(parentId) &&
        parentId !== Number(existing.parent_id || 0)
      ) {
        throw new Error("Circular menu relationships are not allowed.");
      }
    }
  }

  Object.assign(existing, normalized, {
    parent_id: parentId,
    edit_date: new Date(),
    edit_by: Number(userId) || 0,
  });

  await existing.save();
  return existing.toObject();
}



function flattenNestable(items, parentId = 0, result = []) {
  if (!Array.isArray(items)) return result;

  items.forEach((item) => {
    const id = numberValue(item.id, -1);
    if (id <= 0) return;

    const actualParentId = numberValue(
      item.parentID ?? item.parent_id,
      parentId
    );

    result.push({
      id,
      parent_id: actualParentId,
      menu_order: result.length + 1,
    });

    flattenNestable(item.children || [], id, result);
  });

  return result;
}


export async function saveFrontMenuHierarchy(data) {
  let parsed = data;

  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      throw new Error("Invalid menu hierarchy data.");
    }
  }

  const flattened = flattenNestable(parsed);
  if (!flattened.length) {
    throw new Error("No menu hierarchy data was provided.");
  }

  const ids = flattened.map((item) => item.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error("Duplicate menu IDs are not allowed.");
  }

  const existingCount = await PublicFrontMenu.countDocuments({ id: { $in: ids } });
  if (existingCount !== ids.length) {
    throw new Error("One or more menu records could not be found.");
  }

  const existingMenus = await PublicFrontMenu.find({ id: { $in: ids } })
    .select({ id: 1, type_id: 1, parent_id: 1 })
    .lean();
  const typeById = new Map(existingMenus.map((item) => [Number(item.id), Number(item.type_id)]));
  const existingParentById = new Map(
    existingMenus.map((item) => [
      Number(item.id),
      Number(item.parent_id || 0),
    ])
  );
  if (new Set(typeById.values()).size !== 1) {
    const error = new Error("A hierarchy update must contain one Menu Location.");
    error.statusCode = 400;
    throw error;
  }

  const referencedParentIds = [
    ...new Set(
      flattened
        .map((item) => item.parent_id)
        .filter((parentId) => parentId !== 0 && !typeById.has(parentId))
    ),
  ];
  const referencedParents = await PublicFrontMenu.find({
    id: { $in: referencedParentIds },
  })
    .select({ id: 1, type_id: 1 })
    .lean();
  const parentTypeById = new Map(
    referencedParents.map((item) => [Number(item.id), Number(item.type_id)])
  );
  for (const item of flattened) {
    if (item.parent_id === 0) continue;

    const parentType = typeById.get(item.parent_id) ??
      parentTypeById.get(item.parent_id);
    if (parentType !== undefined) {
      if (typeById.get(item.id) !== parentType) {
        throw new Error("The parent menu must be in the same Menu Location.");
      }
    } else if (existingParentById.get(item.id) !== item.parent_id) {
      throw new Error("One or more parent menu records could not be found.");
    }
  }

  validateHierarchyReference(flattened, existingParentById);

  const operations = flattened.map((item) => ({
    updateOne: {
      filter: { id: item.id },
      update: {
        $set: {
          parent_id: item.parent_id,
          menu_order: item.menu_order,
        },
      },
    },
  }));

  await PublicFrontMenu.bulkWrite(operations, { ordered: true });
  return { updated: flattened.length };
}

export async function deleteFrontMenu(id) {
  const numericId = numberValue(id, -1);
  if (numericId === 1) {
    const error = new Error("The Home menu is protected and cannot be deleted.");
    error.statusCode = 400;
    throw error;
  }

  const allMenus = await PublicFrontMenu.find({})
    .select({ id: 1, parent_id: 1 })
    .lean();

  if (!allMenus.some((item) => Number(item.id) === numericId)) {
    throw new Error("Front Menu record not found.");
  }

  const childrenByParent = new Map();

  for (const item of allMenus) {
    const parent = Number(item.parent_id || 0);
    if (!childrenByParent.has(parent)) childrenByParent.set(parent, []);
    childrenByParent.get(parent).push(Number(item.id));
  }

  const idsToDelete = [];
  const visited = new Set();
  const collect = (currentId) => {
    if (visited.has(currentId)) return;
    visited.add(currentId);
    idsToDelete.push(currentId);
    for (const childId of childrenByParent.get(currentId) || []) {
      collect(childId);
    }
  };

  collect(numericId);
  await PublicFrontMenu.deleteMany({ id: { $in: idsToDelete } });

  return { deleted: idsToDelete.length, ids: idsToDelete };
}
