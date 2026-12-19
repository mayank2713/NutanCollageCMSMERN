import Admin from "../admin/admin.model.js";
import Counter from "../menu/counter.model.js";
import mongoose from "mongoose";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FrontEvent,
  FrontExcellence,
  FrontHomeFeature,
  FrontNotice,
  FrontPublicContact,
  FrontPublicContactCategory,
  FrontPublicContactDesignation,
  FrontPublicLocation,
  FrontPublicAcademic,
  FrontPublicAdmitCard,
  FrontPublicModelpapers,
  FrontPublicStudent,
  FrontPublicTimetable,
  FrontPublicSyllabus,
  FrontPublicResults,
  FrontPublicNews,
  FrontPublicRulesActs,
  FrontPublicRulesActsCategory,
  FrontPublicReports,
  FrontPublicReportsCategory,
  FrontPublicCircular,
  FrontPublicCircularCategory,
  FrontPublicDownloads,
  FrontPublicPhotoCategory,
  FrontGallery,
  FrontPublicVideo,
  FrontPublicVideoCategory,
  FrontPublicRTI,
  FrontPublicService,
  FrontPublicSlider,
  FrontPublicStatistic,
  FrontPublicTender,
  FrontPublicTestimonial,
  FrontPublicWhatsNew,
  FrontMessage,
  FrontPublicMedia,
  FrontPublicUserManual,
  FrontPublicImportantLink,
  FrontPublicImportantWebsite,
  FrontPublicSocial,
  FrontPublicFeedback,
  FrontSliderCategory,
  FrontCollegeStat,
  FrontDepartment,
} from "../frontMenu/frontMenuLookup.model.js";
import { getNextSequence } from "../../utils/counter.util.js";
import { sanitizePageHtml } from "../page/page.service.js";

const STATUS_ROLES = new Set([1, 2]);
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;
const uploadRoot = fileURLToPath(new URL("../../../uploads/", import.meta.url));

const MODULES = {
  "contact-board": {
    label: "Contact Board",
    menuId: 340,
    model: FrontPublicContact,
    counter: "contactBoardId",
    upload: {
      directory: "files",
      maxBytes: 300 * 1024,
      mimeExtensions: {
        "image/jpeg": ".jpg",
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en", "email_address", "contact_number"],
  },
  "notice-board": {
    label: "Notice Board",
    menuId: 23,
    model: FrontNotice,
    counter: "noticeBoardId",
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": ".jpg",
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  "acts-rules-category": {
    label: "Acts Rules Category",
    menuId: 323,
    model: FrontPublicRulesActsCategory,
    counter: "actsRulesCategoryId",
    idField: "cat_id",
    statusField: "cat_status",
    orderField: null,
    searchFields: ["cat_title_hi", "cat_title_en"],
  },
  "acts-rules": {
    label: "Acts And Rules",
    menuId: 322,
    model: FrontPublicRulesActs,
    counter: "actsRulesId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": ".jpg",
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  "reports-category": {
    label: "Reports Category",
    menuId: 335,
    model: FrontPublicReportsCategory,
    counter: "reportsCategoryId",
    idField: "cat_id",
    statusField: "cat_status",
    orderField: null,
    searchFields: ["cat_title_hi", "cat_title_en"],
  },
  reports: {
    label: "Reports",
    menuId: 337,
    model: FrontPublicReports,
    counter: "reportsId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  "circular-category": {
    label: "Circular Category",
    menuId: 321,
    model: FrontPublicCircularCategory,
    counter: "circularCategoryId",
    idField: "cat_id",
    statusField: "cat_status",
    orderField: null,
    searchFields: ["cat_title_hi", "cat_title_en"],
  },
  circular: {
    label: "Manage Circular",
    menuId: 319,
    model: FrontPublicCircular,
    counter: "circularId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
      },
    },
    searchFields: ["order_no", "title_hi", "title_en"],
  },
  downloads: {
    label: "Downloads",
    menuId: 21,
    model: FrontPublicDownloads,
    counter: "downloadsId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: { "application/pdf": ".pdf" },
    },
    searchFields: ["title_hi", "title_en"],
  },
  "admit-card": {
    label: "Admit Card",
    menuId: 353,
    model: FrontPublicAdmitCard,
    counter: "admitCardId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  "photo-gallery-category": {
    label: "Photo Gallery Category",
    menuId: 327,
    model: FrontPublicPhotoCategory,
    counter: "photoGalleryCategoryId",
    idField: "cat_id",
    statusField: "cat_status",
    orderField: null,
    searchFields: ["cat_title_hi", "cat_title_en"],
  },
  "video-category": {
    label: "Video Category",
    menuId: 329,
    model: FrontPublicVideoCategory,
    counter: "videoCategoryId",
    idField: "cat_id",
    statusField: "cat_status",
    orderField: null,
    searchFields: ["cat_title_hi", "cat_title_en"],
  },
  "photo-gallery": {
    label: "Photo Gallery",
    menuId: 326,
    model: FrontGallery,
    counter: "photoGalleryId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "gallery",
      maxBytes: 2 * 1024 * 1024,
      mimeExtensions: {
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  "video-gallery": {
    label: "Video Gallery",
    menuId: 328,
    model: FrontPublicVideo,
    counter: "videoGalleryId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "videogallery",
      maxBytes: 10 * 1024 * 1024,
      mimeExtensions: {
        "video/mp4": ".mp4",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  "student-corner": {
    label: "Student Corner",
    menuId: 355,
    model: FrontPublicStudent,
    counter: "studentCornerId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  "time-table": {
    label: "Time Table",
    menuId: 354,
    model: FrontPublicTimetable,
    counter: "timeTableId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  syllabus: {
    label: "Syllabus",
    menuId: 356,
    model: FrontPublicSyllabus,
    counter: "syllabusId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  results: {
    label: "Results",
    menuId: 357,
    model: FrontPublicResults,
    counter: "resultsId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  academic: {
    label: "Academic",
    menuId: 358,
    model: FrontPublicAcademic,
    counter: "academicId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  "model-papers": {
    label: "Model Papers",
    menuId: 359,
    model: FrontPublicModelpapers,
    counter: "modelpapersId",
    orderField: "order_preference",
    cleanupAttachment: true,
    upload: {
      directory: "files",
      maxBytes: 5 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  services: {
    label: "Quick Services",
    menuId: 349,
    model: FrontPublicService,
    counter: "quickServiceId",
    searchFields: ["title_hi", "title_en", "link"],
  },
  events: {
    label: "Events",
    menuId: 363,
    model: FrontEvent,
    counter: "eventId",
    upload: {
      directory: "events",
      maxBytes: 2 * 1024 * 1024,
      mimeExtensions: {
        "image/gif": ".gif",
        "image/jpeg": ".jpg",
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en", "venue_hi", "venue_en"],
  },
  "examination-services": {
    label: "Examination Services",
    menuId: 351,
    model: FrontExcellence,
    counter: "examinationServicesId",
    orderField: "sort_order",
    searchFields: ["title_hi", "title_en", "content_hi", "content_en", "url"],
  },
  "important-dates": {
    label: "Important Dates",
    menuId: 350,
    model: FrontHomeFeature,
    counter: "importantDatesId",
    orderField: "sort_order",
    searchFields: ["title_hi", "title_en", "content_hi", "content_en", "link"],
  },
  "social-links": {
    label: "Social Links",
    menuId: 343,
    model: FrontPublicSocial,
    counter: "socialLinksId",
    orderField: null,
    deletedField: null,
    supportsRecycle: false,
    allowCreate: false,
    allowDelete: false,
    supportsOwnerFilter: false,
    auditFields: {
      createdDate: null,
      createdBy: null,
      updatedDate: null,
      updatedBy: null,
    },
    searchFields: ["name", "location", "link", "li_class"],
  },
  slider: {
    label: "Manage Slider",
    menuId: 19,
    model: FrontPublicSlider,
    counter: "sliderId",
    orderField: null,
    supportsRecycle: false,
    allowPermanentDelete: true,
    cleanupUploadFields: ["attachment_english"],
    uploads: {
      attachment_english: {
        directory: "slider",
        maxBytes: 500 * 1024,
        mimeExtensions: {
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": ".png",
        },
      },
    },
    searchFields: ["title_hi", "title_en", "desc_hi", "desc_en", "desc_url"],
  },
  tender: {
    label: "Manage Tender",
    menuId: 342,
    model: FrontPublicTender,
    counter: "tenderId",
    orderField: "order_preference",
    cleanupUploadFields: [
      "attachment1",
      "attachment2",
      "attachment3",
      "attachment4",
      "attachment5",
      "corrigendum1",
      "corrigendum2",
      "corrigendum3",
      "corrigendum4",
      "corrigendum5",
    ],
    uploads: Object.fromEntries(
      [
        "attachment1",
        "attachment2",
        "attachment3",
        "attachment4",
        "attachment5",
        "corrigendum1",
        "corrigendum2",
        "corrigendum3",
        "corrigendum4",
        "corrigendum5",
      ].map((field) => [field, {
        directory: "files",
        maxBytes: 25 * 1024 * 1024,
        mimeExtensions: {
          "application/pdf": ".pdf",
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": ".png",
        },
      }])
    ),
    searchFields: ["nit_no", "title_hi", "title_en", "remark_hi", "remark_en"],
  },
  feedback: {
    label: "Feedback",
    menuId: 333,
    model: FrontPublicFeedback,
    idField: "feedback_id",
    statusField: "feedback_status",
    deletedField: null,
    orderField: null,
    readOnly: true,
    allowCreate: false,
    allowEdit: false,
    allowDelete: false,
    supportsRecycle: false,
    supportsOwnerFilter: false,
    auditFields: {
      createdDate: null,
      createdBy: null,
      updatedDate: null,
      updatedBy: null,
    },
    searchFields: [
      "feedback_name",
      "feedback_email",
      "feedback_mobile",
      "feedback_subject",
      "feedback_message",
    ],
  },
  "explore-departments": {
    label: "Explore Departments",
    menuId: 360,
    model: FrontDepartment,
    counter: "exploreDepartmentsId",
    orderField: "order_preference",
    cleanupUploadFields: ["image"],
    uploads: {
      image: {
        directory: "exploredepartments",
        maxBytes: 5 * 1024 * 1024,
        mimeExtensions: {
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": ".png",
          "image/webp": ".webp",
        },
      },
    },
    searchFields: [
      "title_hi",
      "title_en",
      "badge_text_hi",
      "badge_text_en",
      "description_hi",
      "description_en",
    ],
  },
  "college-stats": {
    label: "College Stats",
    menuId: 361,
    model: FrontCollegeStat,
    counter: "collegeStatsId",
    orderField: "sort_order",
    searchFields: ["title_hi", "title_en", "count_value", "icon_class"],
  },
  testimonials: {
    label: "Testimonials",
    menuId: 362,
    model: FrontPublicTestimonial,
    counter: "testimonialsId",
    orderField: "sort_order",
    cleanupUploadFields: ["image"],
    uploads: {
      image: {
        directory: "testimonials",
        maxBytes: 5 * 1024 * 1024,
        mimeExtensions: {
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": ".png",
          "image/webp": ".webp",
        },
      },
    },
    searchFields: [
      "student_name_hi",
      "student_name_en",
      "course_hi",
      "course_en",
      "feedback_hi",
      "feedback_en",
    ],
  },
  statistics: {
    label: "Statistics",
    menuId: 352,
    model: FrontPublicStatistic,
    counter: "statisticsId",
    orderField: "sort_order",
    searchFields: ["title_hi", "title_en", "count_value", "icon_class"],
  },
  "admin-news": {
    label: "Admin News",
    menuId: 325,
    model: FrontPublicNews,
    counter: "publicNewsId",
    orderField: "order_preference",
    uploads: {
      attachment: {
        directory: "files",
        maxBytes: 25 * 1024 * 1024,
        mimeExtensions: {
          "application/pdf": [".pdf"],
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": [".png"],
        },
      },
      thumbnail: {
        directory: "news",
        maxBytes: 5 * 1024 * 1024,
        mimeExtensions: {
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": [".png"],
          "image/webp": [".webp"],
        },
      },
    },
    searchFields: ["title_hi", "title_en", "description_hi", "description_en"],
  },
  "whats-new": {
    label: "What's New",
    menuId: 20,
    model: FrontPublicWhatsNew,
    counter: "whatsNewId",
    orderField: "order_preference",
    deletedField: "is_delete",
    supportsRecycle: true,
    uploads: {
      attachment: {
        directory: "files",
        maxBytes: 25 * 1024 * 1024,
        mimeExtensions: {
          "application/pdf": ".pdf",
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": ".png",
        },
      },
      attachment_en: {
        directory: "files",
        maxBytes: 25 * 1024 * 1024,
        mimeExtensions: {
          "application/pdf": ".pdf",
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": ".png",
        },
      },
      attachment_hi: {
        directory: "files",
        maxBytes: 25 * 1024 * 1024,
        mimeExtensions: {
          "application/pdf": ".pdf",
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": ".png",
        },
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  "message-board": {
    label: "Message Board",
    menuId: 320,
    model: FrontMessage,
    counter: "messageBoardId",
    searchFields: ["title_hi", "title_en", "designation_hi", "designation_en"],
    uploads: {
      attachment: {
        directory: "files",
        maxBytes: 5 * 1024 * 1024,
        mimeExtensions: {
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": ".png",
          "image/webp": ".webp",
        },
      },
      signature: {
        directory: "files",
        maxBytes: 5 * 1024 * 1024,
        mimeExtensions: {
          "image/jpeg": [".jpg", ".jpeg"],
          "image/png": ".png",
          "image/webp": ".webp",
        },
      },
    },
  },
  "important-websites": {
    label: "Important Website",
    menuId: 330,
    model: FrontPublicImportantWebsite,
    counter: "importantWebsiteId",
    orderField: "order_preference",
    upload: {
      directory: "impweb",
      maxBytes: 100 * 1024,
      mimeExtensions: {
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
        "image/svg+xml": ".svg",
      },
    },
    supportsRecycle: true,
    searchFields: ["title_hi", "title_en", "url"],
  },
  "important-links": {
    label: "Important Links",
    menuId: 331,
    model: FrontPublicImportantLink,
    counter: "importantLinkId",
    orderField: "order_preference",
    supportsRecycle: true,
    searchFields: ["title_hi", "title_en", "url"],
  },
  "media-library": {
    label: "Media Library",
    menuId: 28,
    model: FrontPublicMedia,
    counter: "mediaLibraryId",
    deletedField: null,
    supportsRecycle: false,
    allowEdit: false,
    allowDelete: false,
    upload: {
      directory: "media",
      maxBytes: 10 * 1024 * 1024,
      mimeExtensions: {
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
        "application/pdf": ".pdf",
        "application/msword": ".doc",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
        "application/vnd.ms-excel": ".xls",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
      },
    },
    searchFields: ["title_hi", "title_en", "attachment"],
  },
  "user-manual": {
    label: "User Manual",
    menuId: 27,
    model: FrontPublicUserManual,
    counter: "userManualId",
    idField: "id",
    orderField: "order_preference",
    deletedField: null,
    supportsRecycle: false,
    auditFields: {
      createdDate: "created_date",
      createdBy: "created_by",
      updatedDate: "updated_date",
      updatedBy: "updated_by",
    },
    upload: {
      directory: "user_manual",
      maxBytes: 5 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": [".jpg", ".jpeg"],
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
  rti: {
    label: "RTI",
    menuId: 332,
    model: FrontPublicRTI,
    counter: "rtiId",
    orderField: "order_preference",
    upload: {
      directory: "files",
      maxBytes: 25 * 1024 * 1024,
      mimeExtensions: {
        "application/pdf": ".pdf",
        "image/jpeg": ".jpg",
        "image/png": ".png",
      },
    },
    searchFields: ["title_hi", "title_en"],
  },
};

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function getManageModuleDefinition(moduleKey) {
  const definition = MODULES[String(moduleKey || "")];
  if (!definition) throw createError("Unknown Manage Modules submodule.", 404);
  return definition;
}

function getIdField(definition) {
  return definition.idField || "id";
}

function getAuditFields(definition) {
  const auditFields = definition.auditFields || {};
  return {
    createdDate: Object.prototype.hasOwnProperty.call(auditFields, "createdDate")
      ? auditFields.createdDate
      : "added_date",
    createdBy: Object.prototype.hasOwnProperty.call(auditFields, "createdBy")
      ? auditFields.createdBy
      : "added_by",
    updatedDate: Object.prototype.hasOwnProperty.call(auditFields, "updatedDate")
      ? auditFields.updatedDate
      : "edit_date",
    updatedBy: Object.prototype.hasOwnProperty.call(auditFields, "updatedBy")
      ? auditFields.updatedBy
      : "edit_by",
  };
}

function getDeletedField(definition) {
  return Object.prototype.hasOwnProperty.call(definition, "deletedField")
    ? definition.deletedField
    : "is_delete";
}

function getStatusField(definition) {
  return definition.statusField || "status";
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw createError("A valid record ID is required.");
  }
  return id;
}

function isObjectId(value) {
  return typeof value === "string" &&
    /^[a-f\d]{24}$/i.test(value) &&
    mongoose.Types.ObjectId.isValid(value);
}

function getRecordIdentifier(definition, record) {
  const idField = getIdField(definition);
  const legacyId = record?.[idField];
  if (Number.isSafeInteger(Number(legacyId)) && Number(legacyId) > 0) {
    return Number(legacyId);
  }
  return record?._id ? String(record._id) : "";
}

function getRecordLocator(definition, identifier) {
  const idField = getIdField(definition);
  if (isObjectId(identifier)) {
    return { _id: new mongoose.Types.ObjectId(identifier) };
  }
  return { [idField]: parseId(identifier) };
}

function parseStatus(value, label = "Status") {
  if (![0, 1, "0", "1"].includes(value)) {
    throw createError(`Please select a valid ${label.toLowerCase()}.`);
  }
  return Number(value);
}

function normalizeText(value, label, maxLength, { required = true, minLength = 0 } = {}) {
  const text = String(value ?? "").trim();
  if (required && text.length === 0) throw createError(`${label} is required.`);
  if (text.length < minLength || text.length > maxLength) {
    throw createError(
      `${label} must contain ${minLength || 0} to ${maxLength} characters.`
    );
  }
  return text;
}

export function parseModuleDate(value, label, { required = true, dateOnly = false } = {}) {
  const text = String(value ?? "").trim();
  if (!text && !required) return null;
  if (!text) throw createError(`${label} is required.`);

  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (!match || (dateOnly && match[4] !== undefined)) {
    throw createError(`${label} must be a valid ${dateOnly ? "date" : "date and time"}.`);
  }
  const [, yearText, monthText, dayText, hourText = "00", minuteText = "00"] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (
    year < 1 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth ||
    hour > 23 ||
    minute > 59
  ) {
    throw createError(`${label} must be a valid date.`);
  }
  const parsed = new Date(
    `${yearText}-${monthText}-${dayText}T${hourText}:${minuteText}:00+05:30`
  );
  if (Number.isNaN(parsed.getTime())) throw createError(`${label} must be a valid date.`);
  return parsed;
}

function dateTimeNow() {
  return new Date();
}

function statusCanBeSet(context) {
  return STATUS_ROLES.has(Number(context.roleId)) &&
    String(context.roleName || "").toUpperCase() !== "EDITOR";
}

function ownerFilter(definition, context) {
  if (definition.supportsOwnerFilter === false) return {};
  return STATUS_ROLES.has(Number(context.roleId))
    ? {}
    : { [getAuditFields(definition).createdBy]: Number(context.adminId) };
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getListOptions(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const requestedLimit = Number.parseInt(query.limit, 10) || DEFAULT_PAGE_SIZE;
  return {
    page,
    limit: Math.min(MAX_PAGE_SIZE, Math.max(1, requestedLimit)),
    search: String(query.search || "").trim(),
    status: query.status === "" || query.status === undefined
      ? null
      : parseStatus(query.status),
    isDeleted: query.includeDeleted === "true",
    categoryId: query.categoryId ? parseId(query.categoryId) : null,
    locationId: query.locationId ? parseId(query.locationId) : null,
    type: query.type === "" || query.type === undefined
      ? null
      : Number(query.type),
  };
}

async function initializeCounter(definition) {
  const idField = getIdField(definition);
  const highest = await definition.model.findOne()
    .sort({ [idField]: -1 })
    .select({ [idField]: 1 })
    .lean();
  await Counter.findOneAndUpdate(
    { _id: definition.counter },
    { $max: { sequence_value: Number(highest?.[idField] || 0) } },
    { upsert: true, returnDocument: "after" }
  );
}

async function hasAttachmentReference(database, filename) {
  const collections = await database.listCollections({}, { nameOnly: true }).toArray();
  const referenceFilter = {
    $expr: {
      $gt: [
        {
          $size: {
            $filter: {
              input: { $objectToArray: "$$ROOT" },
              as: "field",
              cond: {
                $regexMatch: {
                  input: {
                    $convert: {
                      input: "$$field.v",
                      to: "string",
                      onError: "",
                      onNull: "",
                    },
                  },
                  regex: escapeRegExp(filename),
                  options: "i",
                },
              },
            },
          },
        },
        0,
      ],
    },
  };

  for (const { name } of collections) {
    if (await database.collection(name).findOne(referenceFilter, { projection: { _id: 1 } })) {
      return true;
    }
  }
  return false;
}

export async function removeModuleAttachment(filename, {
  database = FrontPublicRulesActs.db.db,
  unlink = fs.unlink,
  logger = console,
  directory = "files",
} = {}) {
  const requestedName = String(filename ?? "").trim();
  const safeName = path.basename(requestedName);
  if (!safeName || safeName !== requestedName || safeName === "." || safeName === "..") {
    logger.warn("Skipped Manage Modules attachment cleanup for an invalid path.");
    return false;
  }

  if (![
    "files",
    "gallery",
    "videogallery",
    "slider",
    "testimonials",
    "exploredepartments",
  ].includes(directory)) {
    logger.warn("Skipped Manage Modules attachment cleanup outside an approved upload directory.");
    return false;
  }

  const approvedDirectory = path.resolve(uploadRoot, directory);
  const filePath = path.resolve(approvedDirectory, safeName);
  if (path.dirname(filePath) !== approvedDirectory) {
    logger.warn("Skipped Manage Modules attachment cleanup outside the approved directory.");
    return false;
  }

  if (!database) {
    logger.error("Unable to verify Manage Modules attachment references; preserving the file.");
    return false;
  }

  try {
    if (await hasAttachmentReference(database, safeName)) return false;
  } catch (error) {
    logger.error("Unable to check Manage Modules attachment references; preserving the file:", error);
    return false;
  }

  try {
    await unlink(filePath);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    logger.error("Unable to remove an unreferenced Manage Modules attachment:", error);
    return false;
  }
}

function getCleanupUploadFields(definition) {
  if (Array.isArray(definition.cleanupUploadFields)) {
    return definition.cleanupUploadFields;
  }
  return definition.cleanupAttachment ? ["attachment"] : [];
}

async function removeChangedUploads(definition, current, next) {
  const cleanupFields = getCleanupUploadFields(definition);
  await Promise.all(cleanupFields.map(async (field) => {
    const oldName = String(current?.[field] || "").trim();
    const nextName = String(next?.[field] || "").trim();
    if (!oldName || oldName === nextName) return;
    const uploadConfig = definition.uploads?.[field] ||
      (field === "attachment" ? definition.upload : null);
    if (!uploadConfig) return;
    await removeModuleAttachment(oldName, {
      directory: uploadConfig.directory,
    });
  }));
}

async function nextId(definition) {
  await initializeCounter(definition);
  return getNextSequence(definition.counter);
}

async function getAdminNames(records, definition) {
  const auditFields = getAuditFields(definition);
  if (!auditFields.createdBy || !auditFields.updatedBy) return new Map();
  const ids = [
    ...new Set(
      records
        .flatMap((record) => [
          Number(record[auditFields.createdBy]),
          Number(record[auditFields.updatedBy]),
        ])
        .filter((id) => Number.isSafeInteger(id) && id > 0)
    ),
  ];
  if (!ids.length) return new Map();
  const admins = await Admin.find({ admin_id: { $in: ids } })
    .select("admin_id admin_fname admin_lname admin_username")
    .lean();
  return new Map(admins.map((admin) => [
    Number(admin.admin_id),
    [admin.admin_fname, admin.admin_lname].filter(Boolean).join(" ").trim() ||
      admin.admin_username ||
      `#${admin.admin_id}`,
  ]));
}

async function enrichRecords(moduleKey, records) {
  const definition = getManageModuleDefinition(moduleKey);
  const auditFields = getAuditFields(definition);
  const adminNames = await getAdminNames(records, definition);
  const idField = getIdField(definition);
  const result = records.map((record) => ({
    ...record,
    id: getRecordIdentifier(definition, record),
    admin_name: adminNames.get(Number(record[auditFields.createdBy])) || "",
    edited_name: adminNames.get(Number(record[auditFields.updatedBy])) || "",
  }));
  if (moduleKey === "slider" && result.length > 0) {
    const categoryIds = [...new Set(result.map((record) => Number(record.cat_id)).filter(Boolean))];
    const categories = await FrontSliderCategory.find({
      cat_id: { $in: categoryIds },
    }).lean();
    const categoryById = new Map(categories.map((item) => [Number(item.cat_id), item]));
    return result.map((record) => ({
      ...record,
      category: categoryById.get(Number(record.cat_id)) || null,
    }));
  }
  if (["acts-rules", "reports", "circular", "photo-gallery", "video-gallery"].includes(moduleKey) && result.length > 0) {
    const categoryIds = [...new Set(result.map((record) => Number(record.cat_id)).filter(Boolean))];
    const categoryModel = moduleKey === "acts-rules"
      ? FrontPublicRulesActsCategory
      : moduleKey === "reports"
        ? FrontPublicReportsCategory
        : moduleKey === "circular"
          ? FrontPublicCircularCategory
      : moduleKey === "photo-gallery"
        ? FrontPublicPhotoCategory
        : FrontPublicVideoCategory;
    const categories = await categoryModel.find({
      cat_id: { $in: categoryIds },
    }).lean();
    const categoryById = new Map(categories.map((item) => [Number(item.cat_id), item]));
    return result.map((record) => ({
      ...record,
      category: categoryById.get(Number(record.cat_id)) || null,
    }));
  }
  if (moduleKey !== "contact-board" || result.length === 0) return result;

  const ids = (field) => [...new Set(result.map((record) => Number(record[field])).filter(Boolean))];
  const [categories, designations, locations] = await Promise.all([
    FrontPublicContactCategory.find({ cat_id: { $in: ids("cat_id") } }).lean(),
    FrontPublicContactDesignation.find({ d_id: { $in: ids("d_id") } }).lean(),
    FrontPublicLocation.find({ id: { $in: ids("location") } }).lean(),
  ]);
  const categoryById = new Map(categories.map((item) => [Number(item.cat_id), item]));
  const designationById = new Map(designations.map((item) => [Number(item.d_id), item]));
  const locationById = new Map(locations.map((item) => [Number(item.id), item]));
  return result.map((record) => ({
    ...record,
    category: categoryById.get(Number(record.cat_id)) || null,
    designation: designationById.get(Number(record.d_id)) || null,
    location_detail: locationById.get(Number(record.location)) || null,
  }));
}

function buildListFilter(moduleKey, definition, options, context) {
  const conditions = [ownerFilter(definition, context)];
  const deletedField = getDeletedField(definition);
  if (deletedField) conditions.push({ [deletedField]: options.isDeleted ? 1 : 0 });
  if (options.status !== null) {
    conditions.push({ [getStatusField(definition)]: options.status });
  }
  if (moduleKey === "user-manual" && options.type !== null) {
    if (![1, 2].includes(options.type)) throw createError("Select a valid manual type.");
    conditions.push({ type: options.type });
  }
  if (moduleKey === "contact-board") {
    if (options.categoryId) conditions.push({ cat_id: options.categoryId });
    if (options.locationId) conditions.push({ location: options.locationId });
  }
  if (["acts-rules", "reports", "circular", "photo-gallery", "video-gallery"].includes(moduleKey) && options.categoryId) {
    conditions.push({ cat_id: options.categoryId });
  }
  if (moduleKey === "slider" && options.categoryId) {
    conditions.push({ cat_id: options.categoryId });
  }
  if (options.search) {
    const expression = new RegExp(escapeRegExp(options.search), "i");
    conditions.push({
      $or: definition.searchFields.map((field) => ({ [field]: expression })),
    });
  }
  return { $and: conditions };
}

export async function listManageModuleRecords(moduleKey, query, context) {
  const definition = getManageModuleDefinition(moduleKey);
  const options = getListOptions(query);
  const filter = buildListFilter(moduleKey, definition, options, context);
  const idField = getIdField(definition);
  const sort = definition.orderField
    ? { [definition.orderField]: 1, [idField]: -1 }
    : { [idField]: 1 };
  const [records, total] = await Promise.all([
    definition.model.find(filter)
      .sort(sort)
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    definition.model.countDocuments(filter),
  ]);
  return {
    data: await enrichRecords(moduleKey, records),
    pagination: {
      page: options.page,
      limit: options.limit,
      total,
      totalPages: Math.ceil(total / options.limit),
    },
    permissions: {
      canSetStatus: definition.readOnly !== true && statusCanBeSet(context),
      canManageAll: STATUS_ROLES.has(Number(context.roleId)),
      canCreate: definition.allowCreate !== false,
      canEdit: definition.allowEdit !== false,
      canRecycle: definition.supportsRecycle !== false && Boolean(getDeletedField(definition)),
      canDelete: definition.allowDelete !== false &&
        (definition.supportsRecycle !== false ||
          definition.allowPermanentDelete === true),
    },
  };
}

export async function getManageModuleOptions(moduleKey, query = {}, context = {}) {
  const definition = getManageModuleDefinition(moduleKey);
  const permissions = {
    canSetStatus: definition.readOnly !== true && statusCanBeSet(context),
    canCreate: definition.allowCreate !== false,
    canEdit: definition.allowEdit !== false,
    canRecycle: definition.supportsRecycle !== false && Boolean(getDeletedField(definition)),
    canDelete: definition.allowDelete !== false &&
      (definition.supportsRecycle !== false ||
        definition.allowPermanentDelete === true),
  };
  if (moduleKey === "slider") {
    const categories = await FrontSliderCategory.find({})
      .sort({ cat_id: 1 })
      .lean();
    return { categories, permissions };
  }
  if (moduleKey === "acts-rules") {
    const categories = await FrontPublicRulesActsCategory.find({
      cat_status: 1,
      is_delete: 0,
    }).sort({ cat_id: 1 }).lean();
    return { categories, permissions };
  }
  if (moduleKey === "reports") {
    const categories = await FrontPublicReportsCategory.find({
      cat_status: 1,
      is_delete: 0,
    }).sort({ cat_id: 1 }).lean();
    return { categories, permissions };
  }
  if (moduleKey === "circular") {
    const categories = await FrontPublicCircularCategory.find({
      cat_status: 1,
      is_delete: 0,
    }).sort({ cat_id: 1 }).lean();
    return { categories, permissions };
  }
  if (moduleKey === "photo-gallery") {
    const categories = await FrontPublicPhotoCategory.find({
      cat_status: 1,
      is_delete: 0,
    }).sort({ cat_id: 1 }).lean();
    return { categories, permissions };
  }
  if (moduleKey === "video-gallery") {
    const categories = await FrontPublicVideoCategory.find({
      cat_status: 1,
      is_delete: 0,
    }).sort({ cat_id: 1 }).lean();
    return { categories, permissions };
  }
  if (moduleKey !== "contact-board") return { permissions };

  const categoryId = Number(query.categoryId);
  const categoryFilter = { cat_status: 1, is_delete: 0 };
  const designationFilter = { status: { $in: [1, "1"] }, is_delete: 0 };
  if (Number.isSafeInteger(categoryId) && categoryId > 0) {
    designationFilter.cat_id = categoryId;
  }

  const [categories, designations, locations] = await Promise.all([
    FrontPublicContactCategory.find(categoryFilter).sort({ cat_id: 1 }).lean(),
    FrontPublicContactDesignation.find(designationFilter)
      .sort({ cat_id: 1, d_id: 1 })
      .lean(),
    FrontPublicLocation.find({ status: 1, is_delete: 0 }).sort({ id: 1 }).lean(),
  ]);
  return { categories, designations, locations, permissions };
}

async function findRecord(moduleKey, id, context, { includeDeleted = false } = {}) {
  const definition = getManageModuleDefinition(moduleKey);
  const locator = getRecordLocator(definition, id);
  const filter = {
    ...locator,
    ...ownerFilter(definition, context),
  };
  const deletedField = getDeletedField(definition);
  if (!includeDeleted && deletedField) filter[deletedField] = 0;
  const record = await definition.model.findOne(filter).lean();
  if (!record) throw createError("Record not found or access denied.", 404);
  return { definition, record };
}

export async function getManageModuleRecord(moduleKey, id, context) {
  const { record } = await findRecord(moduleKey, id, context);
  const [enriched] = await enrichRecords(moduleKey, [record]);
  return enriched;
}

async function validateContactReferences(input) {
  const categoryId = parseId(input.cat_id);
  const designationId = parseId(input.d_id);
  const locationId = parseId(input.location);
  const [category, designation, location] = await Promise.all([
    FrontPublicContactCategory.findOne({
      cat_id: categoryId,
      cat_status: 1,
      is_delete: 0,
    }).select({ cat_id: 1 }).lean(),
    FrontPublicContactDesignation.findOne({
      d_id: designationId,
      cat_id: categoryId,
      status: { $in: [1, "1"] },
      is_delete: 0,
    }).select({ d_id: 1 }).lean(),
    FrontPublicLocation.findOne({
      id: locationId,
      status: 1,
      is_delete: 0,
    }).select({ id: 1 }).lean(),
  ]);
  if (!category) throw createError("Select an active contact category.");
  if (!designation) throw createError("Select a designation belonging to the selected category.");
  if (!location) throw createError("Select an active location.");
  return { cat_id: categoryId, d_id: designationId, location: locationId };
}

function normalizeNotice(input, current, context, attachment) {
  const isAlert = parseStatus(input.is_alert, "alert selection");
  const attachmentName = attachment || current?.attachment || "";
  const badge = isAlert
    ? { badge_text_hi: "NEW", badge_text_en: "NEW", badge_color: "bg-danger" }
    : attachmentName
      ? { badge_text_hi: "PDF", badge_text_en: "PDF", badge_color: "bg-success" }
      : { badge_text_hi: "", badge_text_en: "", badge_color: "bg-danger" };

  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    description_hi: String(input.description_hi ?? "").trim(),
    description_en: String(input.description_en ?? "").trim(),
    is_alert: isAlert,
    ...badge,
    attachment: attachmentName,
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", { dateOnly: true }),
    publish_date: parseModuleDate(input.publish_date, "Published/issued date", { dateOnly: true }),
    is_archive: Number(current?.is_archive) === 1 ? 1 : 0,
    status: statusCanBeSet(context)
      ? parseStatus(input.status)
      : Number(current?.status ?? 0),
  };
}

function normalizeService(input, current, context) {
  input = input || {};
  const descriptionHi =
    String(input.description_hi ?? "").trim() ||
    String(current?.description_hi ?? "").trim();
  const descriptionEn =
    String(input.description_en ?? "").trim() ||
    String(current?.description_en ?? "").trim();
  if (!descriptionHi) throw createError("Hindi description is required.");
  if (!descriptionEn) throw createError("English description is required.");

  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255),
    title_en: normalizeText(input.title_en, "English title", 255),
    description_hi: descriptionHi,
    description_en: descriptionEn,
    icon_class: normalizeText(input.icon_class, "Icon class", 100),
    link: normalizeText(input.link, "Link", 255),
    attachment: current?.attachment || "",
    status: statusCanBeSet(context)
      ? parseStatus(input.status)
      : Number(current?.status ?? 0),
    archive_exp_date: current?.archive_exp_date ||
      new Date("2030-12-31T23:59:59+05:30"),
  };
}

function normalizeEvent(input, current, context, attachment) {
  const start = parseModuleDate(input.event_start_date, "Start date and time", {
    dateOnly: false,
  });
  const end = input.event_end_date
    ? parseModuleDate(input.event_end_date, "End date", { dateOnly: true })
    : start;
  const archiveDate = parseModuleDate(input.archive_date, "Archive date", {
    dateOnly: true,
  });
  const eventTime = start.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  const descriptions = {
    description_hi: sanitizePageHtml(input.description_hi),
    description_en: sanitizePageHtml(input.description_en),
  };
  for (const [field, value] of Object.entries(descriptions)) {
    if (value.length > 60000) {
      throw createError(`${field === "description_hi" ? "Hindi" : "English"} description is too long.`);
    }
  }

  return {
    cat_id: 0,
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    venue_hi: normalizeText(input.venue_hi, "Hindi venue", 255, { required: false }),
    venue_en: normalizeText(input.venue_en, "English venue", 255, { required: false }),
    ...descriptions,
    event_time: eventTime,
    event_start_date: start,
    event_end_date: end,
    archive_exp_date: archiveDate,
    is_archive: Number(current?.is_archive) === 1 ? 1 : 0,
    attachment: attachment || current?.attachment || "",
    status: statusCanBeSet(context)
      ? parseStatus(input.status)
      : Number(current?.status ?? 0),
    is_new: input.is_new === true || input.is_new === "1" || input.is_new === 1 ? 1 : 0,
  };
}

function normalizeStatus(input, current, context) {
  return statusCanBeSet(context)
    ? parseStatus(input.status)
    : Number(current?.status ?? 0);
}

async function normalizeActsRulesCategory(input, current, context) {
  const catTitleHi = normalizeText(input.cat_title_hi, "Hindi category name", 100, {
    minLength: 2,
  });
  const catTitleEn = normalizeText(input.cat_title_en, "English category name", 100, {
    minLength: 2,
  });
  const duplicateFilter = {
    $or: [
      { cat_title_hi: new RegExp(`^${escapeRegExp(catTitleHi)}$`, "i") },
      { cat_title_en: new RegExp(`^${escapeRegExp(catTitleEn)}$`, "i") },
    ],
  };
  if (current) duplicateFilter.cat_id = { $ne: current.cat_id };
  const duplicate = await FrontPublicRulesActsCategory.findOne(duplicateFilter)
    .select({ cat_id: 1 })
    .lean();
  if (duplicate) {
    throw createError("A category with the same Hindi or English name already exists.", 409);
  }

  const catStatus = statusCanBeSet(context)
    ? parseStatus(input.status)
    : Number(current?.cat_status ?? 0);
  if (current && catStatus === 0 && Number(current.cat_status) === 1) {
    const publishedChildren = await FrontPublicRulesActs.countDocuments({
      cat_id: current.cat_id,
      status: 1,
      is_delete: 0,
    });
    if (publishedChildren > 0) {
      throw createError("This category has published Acts and Rules records and cannot be made inactive.", 409);
    }
  }

  return {
    cat_title_hi: catTitleHi,
    cat_title_en: catTitleEn,
    cat_status: catStatus,
  };
}

async function normalizePhotoGalleryCategory(input, current, context) {
  const catTitleHi = normalizeText(input.cat_title_hi, "Hindi category name", 100, {
    minLength: 2,
  });
  const catTitleEn = normalizeText(input.cat_title_en, "English category name", 100, {
    minLength: 2,
  });
  const duplicateFilter = {
    $or: [
      { cat_title_hi: new RegExp(`^${escapeRegExp(catTitleHi)}$`, "i") },
      { cat_title_en: new RegExp(`^${escapeRegExp(catTitleEn)}$`, "i") },
    ],
  };
  if (current) duplicateFilter.cat_id = { $ne: current.cat_id };
  const duplicate = await FrontPublicPhotoCategory.findOne(duplicateFilter)
    .select({ cat_id: 1 })
    .lean();
  if (duplicate) {
    throw createError("A photo gallery category with the same Hindi or English name already exists.", 409);
  }

  const catStatus = statusCanBeSet(context)
    ? parseStatus(input.status)
    : Number(current?.cat_status ?? 0);
  if (current && catStatus === 0 && Number(current.cat_status) === 1) {
    const publishedChildren = await FrontGallery.countDocuments({
      cat_id: current.cat_id,
      status: 1,
      is_delete: 0,
    });
    if (publishedChildren > 0) {
      throw createError("This category has published photo gallery records and cannot be made inactive.", 409);
    }
  }

  return {
    cat_title_hi: catTitleHi,
    cat_title_en: catTitleEn,
    cat_status: catStatus,
  };
}

async function normalizeVideoCategory(input, current, context) {
  const catTitleHi = normalizeText(input.cat_title_hi, "Hindi category name", 100, {
    minLength: 2,
  });
  const catTitleEn = normalizeText(input.cat_title_en, "English category name", 100, {
    minLength: 2,
  });
  const duplicateFilter = {
    $or: [
      { cat_title_hi: new RegExp(`^${escapeRegExp(catTitleHi)}$`, "i") },
      { cat_title_en: new RegExp(`^${escapeRegExp(catTitleEn)}$`, "i") },
    ],
  };
  if (current) duplicateFilter.cat_id = { $ne: current.cat_id };
  const duplicate = await FrontPublicVideoCategory.findOne(duplicateFilter)
    .select({ cat_id: 1 })
    .lean();
  if (duplicate) {
    throw createError("A video category with the same Hindi or English name already exists.", 409);
  }

  return {
    cat_title_hi: catTitleHi,
    cat_title_en: catTitleEn,
    cat_status: statusCanBeSet(context)
      ? parseStatus(input.status)
      : Number(current?.cat_status ?? 0),
  };
}

async function normalizeReportCategory(input, current, context) {
  return normalizeManagedCategory(
    input,
    current,
    context,
    FrontPublicReportsCategory,
    FrontPublicReports,
    "Reports"
  );
}

async function normalizeCircularCategory(input, current, context) {
  return normalizeManagedCategory(
    input,
    current,
    context,
    FrontPublicCircularCategory,
    FrontPublicCircular,
    "Circular"
  );
}

async function normalizeManagedCategory(input, current, context, categoryModel, childModel, label) {
  const catTitleHi = normalizeText(input.cat_title_hi, "Hindi category name", 100, {
    minLength: 2,
  });
  const catTitleEn = normalizeText(input.cat_title_en, "English category name", 100, {
    minLength: 2,
  });
  const duplicateFilter = {
    $or: [
      { cat_title_hi: new RegExp(`^${escapeRegExp(catTitleHi)}$`, "i") },
      { cat_title_en: new RegExp(`^${escapeRegExp(catTitleEn)}$`, "i") },
    ],
  };
  if (current) duplicateFilter.cat_id = { $ne: current.cat_id };
  const duplicate = await categoryModel.findOne(duplicateFilter)
    .select({ cat_id: 1 })
    .lean();
  if (duplicate) {
    throw createError(`A ${label.toLowerCase()} category with the same Hindi or English name already exists.`, 409);
  }

  const catStatus = statusCanBeSet(context)
    ? parseStatus(input.status)
    : Number(current?.cat_status ?? 0);
  if (current && catStatus === 0 && Number(current.cat_status) === 1) {
    const publishedChildren = await childModel.countDocuments({
      cat_id: current.cat_id,
      status: 1,
      is_delete: 0,
    });
    if (publishedChildren > 0) {
      throw createError(`This category has published ${label} records and cannot be made inactive.`, 409);
    }
  }
  return {
    cat_title_hi: catTitleHi,
    cat_title_en: catTitleEn,
    cat_status: catStatus,
  };
}

async function validateRulesActsCategory(value) {
  const categoryId = parseId(value);
  const category = await FrontPublicRulesActsCategory.findOne({
    cat_id: categoryId,
    cat_status: 1,
    is_delete: 0,
  }).select({ cat_id: 1 }).lean();
  if (!category) throw createError("Select an active Acts Rules category.");
  return categoryId;
}

async function validatePhotoGalleryCategory(value) {
  const categoryId = parseId(value);
  const category = await FrontPublicPhotoCategory.findOne({
    cat_id: categoryId,
    cat_status: 1,
    is_delete: 0,
  }).select({ cat_id: 1 }).lean();
  if (!category) throw createError("Select an active Photo Gallery category.");
  return categoryId;
}

async function validateVideoCategory(value) {
  const categoryId = parseId(value);
  const category = await FrontPublicVideoCategory.findOne({
    cat_id: categoryId,
    cat_status: 1,
    is_delete: 0,
  }).select({ cat_id: 1 }).lean();
  if (!category) throw createError("Select an active Video Gallery category.");
  return categoryId;
}

function normalizeRulesActs(input, current, context, attachment) {
  const status = normalizeStatus(input, current, context);
  const existingPublishDate = current?.publishdateext || null;
  let publishDate = dateTimeNow();
  if (status === 1) {
    if (input.publish_date) {
      publishDate = parseModuleDate(input.publish_date, "Publish date", {
        dateOnly: true,
      });
    } else if (!statusCanBeSet(context) && existingPublishDate) {
      publishDate = existingPublishDate;
    } else {
      throw createError("Publish date is required when the record is published.");
    }
  }
  const attachmentName = attachment || current?.attachment || "";
  if (!attachmentName) throw createError("An attachment is required.");

  return {
    cat_id: current?.cat_id,
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    attachment: attachmentName,
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", {
      dateOnly: true,
    }),
    publishdateext: publishDate,
    type: Number(current?.type || 0),
    is_new: input.is_new === undefined
      ? Number(current?.is_new || 0)
      : normalizeBoolean(input.is_new),
    order_preference: Number(current?.order_preference || 0),
    status,
  };
}

function normalizeSafeLink(value) {
  const text = normalizeText(value, "URL", 255);
  if (
    /^(?:https?:)?\/\//i.test(text) ||
    text.startsWith("/") ||
    text.startsWith("#")
  ) {
    return text;
  }
  throw createError("URL must be an HTTP(S) URL or a site-relative path.");
}

function normalizeModuleLink(value, label, maxLength) {
  const text = normalizeText(value, label, maxLength);
  if (/^https?:\/\//i.test(text)) {
    let url;
    try {
      url = new URL(text);
    } catch {
      throw createError(`${label} must be a valid HTTP(S) URL or site-relative path.`);
    }
    if (!["http:", "https:"].includes(url.protocol)) {
      throw createError(`${label} must use HTTP or HTTPS.`);
    }
    return text;
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(text) || text.startsWith("//")) {
    throw createError(`${label} must use HTTP(S) or a site-relative path.`);
  }
  if (
    text.startsWith("/") ||
    text.startsWith("#") ||
    /^[a-z\d._~/-]+(?:[?#][a-z\d._~!$&'()*+,;=:@%/-]*)?$/i.test(text)
  ) {
    return text;
  }
  throw createError(`${label} must use HTTP(S) or a site-relative path.`);
}

function normalizeWhatsNew(input, current, context, uploads) {
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    attachment: uploads.attachment || current?.attachment || "",
    attachment_en: uploads.attachment_en || current?.attachment_en || "",
    attachment_hi: uploads.attachment_hi || current?.attachment_hi || "",
    status: normalizeStatus(input, current, context),
    order_preference: Number(current?.order_preference || 1),
    is_alert: parseStatus(input.is_alert ?? current?.is_alert ?? 0, "alert selection"),
    is_archive: normalizeBoolean(input.is_archive ?? current?.is_archive ?? 0),
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", {
      dateOnly: true,
    }),
  };
}

function normalizeMessageBoard(input, current, context, uploads) {
  return {
    title_hi: normalizeText(input.title_hi, "Hindi name", 150, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English name", 150, { minLength: 2 }),
    designation_hi: normalizeText(input.designation_hi, "Hindi designation", 150, { minLength: 2 }),
    designation_en: normalizeText(input.designation_en, "English designation", 150, { minLength: 2 }),
    heading_hi: normalizeText(input.heading_hi, "Hindi section heading", 255, { required: false }),
    heading_en: normalizeText(input.heading_en, "English section heading", 255, { required: false }),
    message_hi: sanitizePageHtml(String(input.message_hi ?? "").trim()),
    message_en: sanitizePageHtml(String(input.message_en ?? "").trim()),
    experience: normalizeText(input.experience || current?.experience || "35+", "Experience", 50, { required: false }),
    experience_text_en: normalizeText(
      input.experience_text_en || current?.experience_text_en || "Years of Excellence",
      "English experience label",
      100,
      { required: false },
    ),
    experience_text_hi: normalizeText(
      input.experience_text_hi || current?.experience_text_hi || "उत्कृष्टता के वर्ष",
      "Hindi experience label",
      100,
      { required: false },
    ),
    attachment: uploads.attachment || current?.attachment || "",
    signature: uploads.signature || current?.signature || "",
    status: normalizeStatus(input, current, context),
  };
}

function normalizeImportantWebsite(input, current, context, attachment) {
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    url: normalizeModuleLink(input.url, "URL", 100),
    attachment: attachment || current?.attachment || "",
    status: normalizeStatus(input, current, context),
    is_slide: normalizeBoolean(input.is_slide ?? current?.is_slide ?? 0),
    order_preference: Number(current?.order_preference || 1),
  };
}

function normalizeImportantLink(input, current, context) {
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    url: normalizeModuleLink(input.url, "URL", 100),
    status: normalizeStatus(input, current, context),
    is_alert: parseStatus(input.is_alert ?? current?.is_alert ?? 0, "alert selection"),
    order_preference: Number(current?.order_preference || 1),
  };
}

function normalizeMediaLibrary(input, current, context, attachment) {
  const attachmentName = attachment || current?.attachment || "";
  if (!attachmentName) throw createError("A media file is required.");
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    attachment: attachmentName,
    status: normalizeStatus(input, current, context),
  };
}

function normalizeUserManual(input, current, context, uploads) {
  const type = Number(input.type);
  if (![1, 2].includes(type)) {
    throw createError("Select either a URL or an attachment.");
  }
  const attachment = type === 2
    ? uploads.attachment || (Number(current?.type) === 2 ? current.attachment : "")
    : "";
  const url = type === 1
    ? normalizeModuleLink(input.url, "URL", 400)
    : "";
  if (type === 2 && !attachment) throw createError("A manual document is required.");
  return {
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    type,
    attachment,
    url,
    status: normalizeStatus(input, current, context),
    order_preference: Number(current?.order_preference || 1),
  };
}

function normalizeAdmitCard(input, current, context, attachment) {
  const linkType = Number(input.link_type);
  if (![1, 2].includes(linkType)) {
    throw createError("Select either a PDF upload or a URL.");
  }
  const url = linkType === 2 ? normalizeSafeLink(input.url) : "";
  const attachmentName = linkType === 1
    ? attachment || (Number(current?.link_type) === 1 ? current.attachment : "")
    : "";
  if (linkType === 1 && !attachmentName) {
    throw createError("A PDF attachment is required for file links.");
  }

  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    link_type: linkType,
    url,
    attachment: attachmentName,
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", {
      dateOnly: true,
    }),
    status: normalizeStatus(input, current, context),
    is_new: Number(current?.is_new || 0),
  };
}

function normalizeStudentResource(
  input,
  current,
  context,
  attachment,
  { requireAttachment = true, editableNew = false } = {}
) {
  const linkType = Number(input.link_type);
  if (![1, 2].includes(linkType)) {
    throw createError("Select either a file upload or a URL.");
  }
  const attachmentName = linkType === 1
    ? attachment || (Number(current?.link_type) === 1 ? current.attachment : "")
    : "";
  if (linkType === 1 && requireAttachment && !attachmentName) {
    throw createError("An attachment is required for file links.");
  }
  const url = linkType === 2 ? normalizeSafeLink(input.url) : "";

  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    link_type: linkType,
    url,
    attachment: attachmentName,
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", {
      dateOnly: true,
    }),
    status: normalizeStatus(input, current, context),
    is_new: editableNew
      ? normalizeBoolean(input.is_new)
      : Number(current?.is_new || 0),
    order_preference: Number(current?.order_preference || 1),
  };
}

async function validateBatch7Category(categoryModel, value, label) {
  const categoryId = parseId(value);
  const category = await categoryModel.findOne({
    cat_id: categoryId,
    cat_status: 1,
    is_delete: 0,
  }).select({ cat_id: 1 }).lean();
  if (!category) throw createError(`Select an active ${label} category.`);
  return categoryId;
}

function normalizeReport(input, current, context, attachment) {
  const status = normalizeStatus(input, current, context);
  const attachmentName = attachment || current?.attachment || "";
  if (!attachmentName) throw createError("A report attachment is required.");
  let publishDate = current?.publishdateext || dateTimeNow();
  if (status === 1) {
    if (input.publish_date) {
      publishDate = parseModuleDate(input.publish_date, "Publish date", { dateOnly: true });
    } else if (!current?.publishdateext || Number(current.status) !== 1) {
      throw createError("Publish date is required when the report is published.");
    }
  } else if (input.publish_date) {
    publishDate = parseModuleDate(input.publish_date, "Publish date", { dateOnly: true });
  }
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    attachment: attachmentName,
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", { dateOnly: true }),
    publishdateext: publishDate,
    type: Number(current?.type || 0),
    is_new: input.is_new === undefined
      ? Number(current?.is_new || 0)
      : normalizeBoolean(input.is_new),
    is_archive: Number(current?.is_archive || 0),
    status,
    order_preference: Number(current?.order_preference || 1),
  };
}

function normalizeCircular(input, current, context, attachment) {
  const status = normalizeStatus(input, current, context);
  const attachmentName = attachment || current?.attachment || "";
  if (!attachmentName) throw createError("A circular attachment is required.");
  let publishDate = current?.publishdateext || dateTimeNow();
  if (status === 1) {
    if (input.publish_date) {
      publishDate = parseModuleDate(input.publish_date, "Publish date", { dateOnly: true });
    } else if (!current?.publishdateext || Number(current.status) !== 1) {
      throw createError("Publish date is required when the circular is published.");
    }
  } else if (input.publish_date) {
    publishDate = parseModuleDate(input.publish_date, "Publish date", { dateOnly: true });
  }
  return {
    sec_id: Number(current?.sec_id || 0),
    cat_id: Number(input.cat_id),
    order_no: normalizeText(input.order_no, "Circular number", 255, { minLength: 2 }),
    title_hi: normalizeText(input.title_hi, "Hindi subject", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English subject", 255, { minLength: 2 }),
    issed_to: Number(current?.issed_to || 0),
    issed_by: Number(current?.issed_by || 0),
    attachment: attachmentName,
    f_year: Number(current?.f_year || 0),
    type: Number(current?.type || 1),
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", { dateOnly: true }),
    order_date: parseModuleDate(input.order_date, "Circular date", { dateOnly: true }),
    publishdateext: publishDate,
    is_alert: parseStatus(input.is_alert, "alert selection"),
    is_new: input.is_new === undefined
      ? Number(current?.is_new || 0)
      : normalizeBoolean(input.is_new),
    year: Number(current?.year || 2020),
    is_archive: Number(current?.is_archive || 0),
    status,
    order_preference: Number(current?.order_preference || 1),
  };
}

function normalizeDownload(input, current, context, attachment) {
  const linkType = Number(input.link_type);
  if (![1, 2].includes(linkType)) throw createError("Select either a PDF upload or a URL.");
  const attachmentName = linkType === 1
    ? attachment || (Number(current?.link_type) === 1 ? current.attachment : "")
    : "";
  const url = linkType === 2 ? normalizeSafeLink(input.url) : "";
  if (linkType === 1 && !attachmentName) throw createError("A PDF attachment is required.");
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    link_type: linkType,
    url,
    attachment: attachmentName,
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", { dateOnly: true }),
    status: normalizeStatus(input, current, context),
    is_new: input.is_new === undefined
      ? Number(current?.is_new || 0)
      : normalizeBoolean(input.is_new),
    order_preference: Number(current?.order_preference || 1),
  };
}

function normalizeVideoGallery(input, current, context, attachment) {
  const type = Number(input.type);
  if (![1, 2].includes(type)) {
    throw createError("Select either a local MP4 video or a video URL.");
  }

  const attachmentName = type === 1
    ? attachment || current?.attachment || ""
    : current?.attachment || "";
  if (type === 1 && !attachmentName) {
    throw createError("An MP4 attachment is required for local videos.");
  }

  const status = normalizeStatus(input, current, context);
  let publishDate = current?.publishdateext || dateTimeNow();
  if (status === 1) {
    if (input.publish_date) {
      publishDate = parseModuleDate(input.publish_date, "Publish date", {
        dateOnly: true,
      });
    } else if (!current?.publishdateext) {
      throw createError("Publish date is required when the video is published.");
    }
  } else if (input.publish_date) {
    publishDate = parseModuleDate(input.publish_date, "Publish date", {
      dateOnly: true,
    });
  }

  return {
    cat_id: Number(input.cat_id),
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    type,
    url: type === 2 ? normalizeSafeLink(input.url) : "",
    attachment: attachmentName,
    status,
    publishdateext: publishDate,
    is_default: input.is_default === undefined
      ? Number(current?.is_default || 0)
      : normalizeBoolean(input.is_default),
    order_preference: Number(current?.order_preference || 1),
  };
}

function normalizePhotoGallery(input, current, context, attachment) {
  const attachmentName = attachment || current?.attachment || "";
  if (!attachmentName) throw createError("A photo gallery image is required.");
  return {
    cat_id: Number(input.cat_id),
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    attachment: attachmentName,
    status: normalizeStatus(input, current, context),
    order_preference: Number(current?.order_preference || 1),
  };
}

function normalizeRequiredContent(value, label) {
  const content = String(value ?? "").trim();
  if (!content) throw createError(`${label} is required.`);
  return content;
}

function normalizeBoolean(value) {
  return value === true || value === "1" || value === 1 ? 1 : 0;
}

function normalizeUrl(value, label, maxLength) {
  const text = normalizeText(value, label, maxLength, { required: false });
  if (!text) return "";
  let url;
  try {
    url = new URL(text);
  } catch {
    throw createError(`${label} must be a valid URL.`);
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw createError(`${label} must use HTTP or HTTPS.`);
  }
  return text;
}

function normalizeNews(input, current, context, uploads) {
  const type = Number(input.type);
  if (![1, 2].includes(type)) {
    throw createError("Select either a link or an attachment.");
  }

  const attachment = uploads.attachment || current?.attachment || "";
  const link = normalizeUrl(input.link, "URL", 255);
  if (type === 1 && !link) throw createError("URL is required for link items.");
  if (type === 2 && !attachment) {
    throw createError("An attachment is required for attachment items.");
  }
  const status = normalizeStatus(input, current, context);
  const descriptionHi = normalizeRequiredContent(input.description_hi, "Hindi description");
  const descriptionEn = normalizeRequiredContent(input.description_en, "English description");
  if (descriptionHi.length < 2) throw createError("Hindi description must contain at least 2 characters.");
  if (descriptionEn.length < 2) throw createError("English description must contain at least 2 characters.");

  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    description_hi: sanitizePageHtml(descriptionHi),
    description_en: sanitizePageHtml(descriptionEn),
    attachment,
    thumbnail: uploads.thumbnail || current?.thumbnail || "",
    type,
    link,
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", {
      dateOnly: true,
    }),
    publishdateext: status === 1
      ? parseModuleDate(input.publish_date, "Publish date", { dateOnly: true })
      : dateTimeNow(),
    is_alert: parseStatus(input.is_alert, "alert selection"),
    is_new: input.is_new === undefined
      ? Number(current?.is_new || 0)
      : normalizeBoolean(input.is_new),
    is_archive: Number(current?.is_archive || 0),
    status,
  };
}

function normalizeExaminationServices(input, current, context) {
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255),
    title_en: normalizeText(input.title_en, "English title", 255),
    content_hi: normalizeRequiredContent(input.content_hi, "Hindi content"),
    content_en: normalizeRequiredContent(input.content_en, "English content"),
    icon_class: normalizeText(input.icon_class, "Icon class", 100),
    url: normalizeText(input.url, "URL", 500, { required: false }),
    status: normalizeStatus(input, current, context),
    sort_order: Number(current?.sort_order || 1),
  };
}

function normalizeImportantDates(input, current, context) {
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255),
    title_en: normalizeText(input.title_en, "English title", 255),
    content_hi: normalizeRequiredContent(input.content_hi, "Hindi content"),
    content_en: normalizeRequiredContent(input.content_en, "English content"),
    image: current?.image || "",
    icon_class: normalizeText(input.icon_class, "Icon class", 100),
    link: normalizeText(input.link, "Link", 255),
    status: normalizeStatus(input, current, context),
    sort_order: Number(current?.sort_order || 1),
    is_archive: Number(current?.is_archive || 0),
    archive_exp_date: current?.archive_exp_date ||
      parseModuleDate("2030-12-31", "Archive date", { dateOnly: true }),
    created_at: current?.created_at || dateTimeNow(),
    updated_at: dateTimeNow(),
  };
}

function normalizeStatistics(input, current, context) {
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255),
    title_en: normalizeText(input.title_en, "English title", 255),
    count_value: normalizeText(input.count_value, "Count value", 50),
    icon_class: normalizeText(input.icon_class, "Icon class", 100),
    status: normalizeStatus(input, current, context),
    sort_order: Number(current?.sort_order || 1),
  };
}

async function validateSliderCategory(value) {
  const categoryId = parseId(value);
  const category = await FrontSliderCategory.findOne({ cat_id: categoryId })
    .select({ cat_id: 1 })
    .lean();
  if (!category) throw createError("Select a valid slider category.");
  return categoryId;
}

function normalizeSlider(input, current, context, uploads) {
  const attachmentEnglish =
    uploads.attachment_english || current?.attachment_english || "";
  if (!current && !attachmentEnglish) {
    throw createError("An English slider image is required.");
  }
  const url = String(input.url ?? "").trim();
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    desc_hi: normalizeText(input.desc_hi, "Hindi description", 5000, {
      required: false,
    }),
    desc_en: normalizeText(input.desc_en, "English description", 5000, {
      required: false,
    }),
    attachment_english: attachmentEnglish,
    desc_url: url
      ? normalizeModuleLink(url, "Slider URL", 255)
      : "",
    status: normalizeStatus(input, current, context),
    order_preference: Number(current?.order_preference || 1),
  };
}

function normalizeTender(input, current, context, uploads) {
  const status = normalizeStatus(input, current, context);
  const publishDate = status === 1
    ? parseModuleDate(input.publish_date, "Publish date", { dateOnly: true })
    : dateTimeNow();
  const applyLink = String(input.applylink ?? "").trim();
  const attachmentFields = [
    "attachment1",
    "attachment2",
    "attachment3",
    "attachment4",
    "attachment5",
    "corrigendum1",
    "corrigendum2",
    "corrigendum3",
    "corrigendum4",
    "corrigendum5",
  ];
  const files = Object.fromEntries(attachmentFields.map((field) => [
    field,
    uploads[field] || current?.[field] || "",
  ]));

  return {
    nit_no: normalizeText(input.nit_no, "NIT number", 255, { minLength: 2 }),
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    description_hi: String(current?.description_hi || ""),
    description_en: String(current?.description_en || ""),
    remark_hi: normalizeText(input.remark_hi, "Hindi remark", Infinity, {
      required: false,
    }),
    remark_en: normalizeText(input.remark_en, "English remark", Infinity, {
      required: false,
    }),
    applylink: applyLink
      ? normalizeModuleLink(applyLink, "Apply link", 500)
      : "",
    ...files,
    issue_date: parseModuleDate(input.issue_date, "Issue date", {
      dateOnly: true,
    }),
    last_date: parseModuleDate(input.last_date, "Last date", {
      required: false,
      dateOnly: true,
    }),
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", {
      dateOnly: true,
    }),
    publishdateext: publishDate,
    closing_date: current?.closing_date || null,
    is_alert: parseStatus(input.is_alert, "alert selection"),
    is_new: input.is_new === undefined
      ? Number(current?.is_new || 0)
      : normalizeBoolean(input.is_new),
    status,
    order_preference: Number(current?.order_preference || 1),
    order_date: current?.order_date || null,
  };
}

function normalizeExploreDepartments(input, current, context, uploads) {
  const image = uploads.image || current?.image || "";
  const link = String(input.link ?? "").trim();
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    badge_text_hi: normalizeText(input.badge_text_hi, "Hindi badge", 100, {
      required: false,
    }),
    badge_text_en: normalizeText(input.badge_text_en, "English badge", 100, {
      required: false,
    }),
    icon: normalizeText(input.icon, "Icon class", 100, {
      required: false,
    }),
    description_hi: normalizeText(input.description_hi, "Hindi description", Infinity, {
      minLength: 2,
    }),
    description_en: normalizeText(input.description_en, "English description", Infinity, {
      minLength: 2,
    }),
    features_hi: normalizeText(input.features_hi, "Hindi features", 255, {
      required: false,
    }),
    features_en: normalizeText(input.features_en, "English features", 255, {
      required: false,
    }),
    students_count: normalizeText(input.students_count, "Students count", 50, {
      required: false,
    }),
    faculty_count: normalizeText(input.faculty_count, "Faculty count", 50, {
      required: false,
    }),
    link: link
      ? normalizeModuleLink(link, "Department link", 255)
      : "#",
    image,
    status: normalizeStatus(input, current, context),
    is_archive: Number(current?.is_archive || 0),
    order_preference: Number(current?.order_preference || 1),
  };
}

function normalizeTestimonials(input, current, context, uploads) {
  const rating = input.rating === undefined || input.rating === ""
    ? Number(current?.rating || 5)
    : Number(input.rating);
  return {
    student_name_hi: normalizeText(input.student_name_hi, "Hindi student name", 255, {
      minLength: 2,
    }),
    student_name_en: normalizeText(input.student_name_en, "English student name", 255, {
      minLength: 2,
    }),
    course_hi: normalizeText(input.course_hi, "Hindi course", 255, {
      required: false,
    }),
    course_en: normalizeText(input.course_en, "English course", 255, {
      required: false,
    }),
    feedback_hi: normalizeText(input.feedback_hi, "Hindi feedback", Infinity, {
      minLength: 2,
    }),
    feedback_en: normalizeText(input.feedback_en, "English feedback", Infinity, {
      minLength: 2,
    }),
    image: uploads.image || current?.image || "",
    rating: Number.isInteger(rating) && rating >= 1 && rating <= 5
      ? rating
      : 5,
    status: normalizeStatus(input, current, context),
    sort_order: Number(current?.sort_order || 1),
  };
}

function normalizeSocialLink(value) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  let url;
  try {
    url = new URL(text);
  } catch {
    throw createError("Social link must be a valid HTTP(S) URL.");
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw createError("Social link must use HTTP or HTTPS.");
  }
  return text;
}

function normalizeSocialLinks(input) {
  return {
    link: normalizeSocialLink(input.link),
  };
}

function normalizeRti(input, current, context, uploads) {
  const attachment = uploads.attachment || current?.attachment || "";
  if (!attachment) throw createError("An attachment is required.");
  return {
    title_hi: normalizeText(input.title_hi, "Hindi title", 255, { minLength: 2 }),
    title_en: normalizeText(input.title_en, "English title", 255, { minLength: 2 }),
    attachment,
    archive_exp_date: parseModuleDate(input.archive_date, "Archive date", {
      dateOnly: true,
    }),
    status: normalizeStatus(input, current, context),
    is_new: input.is_new === undefined
      ? Number(current?.is_new || 0)
      : normalizeBoolean(input.is_new),
  };
}

function normalizeUploads(uploads) {
  if (typeof uploads === "string") return { attachment: uploads };
  return uploads || {};
}

async function normalizeRecord(moduleKey, input, current, context, uploadedFiles) {
  input = input || {};
  const uploads = normalizeUploads(uploadedFiles);
  const attachment = uploads.attachment || "";
  if (moduleKey === "acts-rules-category") {
    return normalizeActsRulesCategory(input, current, context);
  }
  if (moduleKey === "photo-gallery-category") {
    return normalizePhotoGalleryCategory(input, current, context);
  }
  if (moduleKey === "video-category") {
    return normalizeVideoCategory(input, current, context);
  }
  if (moduleKey === "reports-category") {
    return normalizeReportCategory(input, current, context);
  }
  if (moduleKey === "circular-category") {
    return normalizeCircularCategory(input, current, context);
  }
  if (moduleKey === "reports") {
    return {
      ...normalizeReport(input, current, context, attachment),
      cat_id: await validateBatch7Category(FrontPublicReportsCategory, input.cat_id, "Reports"),
    };
  }
  if (moduleKey === "circular") {
    return {
      ...normalizeCircular(input, current, context, attachment),
      cat_id: await validateBatch7Category(FrontPublicCircularCategory, input.cat_id, "Circular"),
    };
  }
  if (moduleKey === "downloads") return normalizeDownload(input, current, context, attachment);
  if (moduleKey === "acts-rules") {
    return {
      ...normalizeRulesActs(input, current, context, attachment),
      cat_id: await validateRulesActsCategory(input.cat_id),
    };
  }
  if (moduleKey === "admit-card") {
    return normalizeAdmitCard(input, current, context, attachment);
  }
  if (moduleKey === "photo-gallery") {
    return {
      ...normalizePhotoGallery(input, current, context, attachment),
      cat_id: await validatePhotoGalleryCategory(input.cat_id),
    };
  }
  if (moduleKey === "video-gallery") {
    return {
      ...normalizeVideoGallery(input, current, context, attachment),
      cat_id: await validateVideoCategory(input.cat_id),
    };
  }
  if (moduleKey === "academic") {
    return normalizeStudentResource(input, current, context, attachment);
  }
  if (moduleKey === "model-papers") {
    return normalizeStudentResource(input, current, context, attachment, {
      requireAttachment: false,
      editableNew: true,
    });
  }
  if (["student-corner", "time-table", "syllabus", "results"].includes(moduleKey)) {
    return normalizeStudentResource(input, current, context, attachment);
  }
  if (moduleKey === "contact-board") {
    const references = await validateContactReferences(input);
    return {
      type: 1,
      ...references,
      title_hi: normalizeText(input.title_hi, "Hindi name", 255, { minLength: 2 }),
      title_en: normalizeText(input.title_en, "English name", 255, { minLength: 2 }),
      email_address: normalizeText(input.email_address, "Email address", 100, { required: false }),
      contact_number: normalizeText(input.contact_number, "Contact number", 255, { required: false }),
      phone_number: normalizeText(input.phone_number, "Phone number", 100, { required: false }),
      res_phone_number: normalizeText(input.res_phone_number, "Address", 100, { required: false }),
      attachment: attachment || current?.attachment || "",
      status: statusCanBeSet(context)
        ? parseStatus(input.status)
        : Number(current?.status ?? 0),
      order_preference: Number(current?.order_preference || 1),
    };
  }
  if (moduleKey === "notice-board") return normalizeNotice(input, current, context, attachment);
  if (moduleKey === "services") return normalizeService(input, current, context);
  if (moduleKey === "events") return normalizeEvent(input, current, context, attachment);
  if (moduleKey === "examination-services") {
    return normalizeExaminationServices(input, current, context);
  }
  if (moduleKey === "important-dates") {
    return normalizeImportantDates(input, current, context);
  }
  if (moduleKey === "social-links") {
    return normalizeSocialLinks(input);
  }
  if (moduleKey === "slider") {
    return {
      ...normalizeSlider(input, current, context, uploads),
      cat_id: await validateSliderCategory(input.cat_id),
    };
  }
  if (moduleKey === "tender") {
    return normalizeTender(input, current, context, uploads);
  }
  if (moduleKey === "explore-departments") {
    return normalizeExploreDepartments(input, current, context, uploads);
  }
  if (moduleKey === "college-stats") {
    return normalizeStatistics(input, current, context);
  }
  if (moduleKey === "testimonials") {
    return normalizeTestimonials(input, current, context, uploads);
  }
  if (moduleKey === "statistics") return normalizeStatistics(input, current, context);
  if (moduleKey === "whats-new") return normalizeWhatsNew(input, current, context, uploads);
  if (moduleKey === "admin-news") return normalizeNews(input, current, context, uploads);
  if (moduleKey === "message-board") return normalizeMessageBoard(input, current, context, uploads);
  if (moduleKey === "important-websites") {
    return normalizeImportantWebsite(input, current, context, attachment);
  }
  if (moduleKey === "important-links") return normalizeImportantLink(input, current, context);
  if (moduleKey === "media-library") return normalizeMediaLibrary(input, current, context, attachment);
  if (moduleKey === "user-manual") return normalizeUserManual(input, current, context, uploads);
  return normalizeRti(input, current, context, uploads);
}

async function logManageModuleActivity({
  definition,
  moduleKey,
  action,
  record,
  recordId,
  context,
}) {
  const db = mongoose.connection?.db;
  const collection = db?.collection?.("tbl_admin_activity_log");
  if (typeof collection?.insertOne !== "function") return;
  const label = definition?.label || moduleKey;
  const title =
    record?.title_en ||
    record?.title_hi ||
    record?.name ||
    record?.cat_title_en ||
    record?.cat_title_hi ||
    record?.dept_name_en ||
    record?.dept_name_hi ||
    record?.heading_en ||
    record?.heading_hi ||
    "";
  const description = title ? String(title).trim() : `${label} #${recordId ?? ""}`;
  try {
    await collection.insertOne({
      admin_id: Number(context?.adminId) || null,
      module: label,
      module_key: moduleKey,
      action,
      record_id: recordId ?? null,
      description,
      created_at: new Date(),
    });
  } catch (error) {
    console.error(`Failed to write Manage Logs entry for ${moduleKey}:`, error.message);
  }
}

export async function createManageModuleRecord(moduleKey, input, context, uploadedFiles = "") {
  const definition = getManageModuleDefinition(moduleKey);
  if (definition.allowCreate === false) {
    throw createError("Creating records is not available for this submodule.", 403);
  }
  const idField = getIdField(definition);
  const auditFields = getAuditFields(definition);
  const now = dateTimeNow();
  const record = await normalizeRecord(moduleKey, input, null, context, uploadedFiles);
  const orderField = definition.orderField;
  if (orderField) {
    const lastOrderedRecord = await definition.model.findOne()
      .sort({ [orderField]: -1 })
      .select({ [orderField]: 1 })
      .lean();
    record[orderField] = Number(lastOrderedRecord?.[orderField] || 0) + 1;
  }
  const id = await nextId(definition);
  const document = {
    ...record,
    [idField]: id,
    [auditFields.createdDate]: now,
    [auditFields.createdBy]: Number(context.adminId),
    [auditFields.updatedDate]: now,
    [auditFields.updatedBy]: Number(context.adminId),
  };
  const deletedField = getDeletedField(definition);
  if (deletedField) document[deletedField] = 0;
  if (orderField) {
    document[orderField] = Number(record[orderField] || 1);
    if (definition.orderModifiedDateField !== null) {
      document[definition.orderModifiedDateField || "order_modified_date"] = now;
    }
  }
  if (moduleKey === "video-gallery" && Number(record.is_default) === 1) {
    await FrontPublicVideo.updateMany(
      { is_default: 1 },
      { $set: { is_default: 0 } }
    );
  }
  await definition.model.create(document);
  await logManageModuleActivity({
    definition,
    moduleKey,
    action: "Create",
    record: document,
    recordId: id,
    context,
  });
  try {
    return await getManageModuleRecord(moduleKey, id, context);
  } catch (lookupError) {
    console.error(
      `Manage Modules insert committed for ${moduleKey} #${id}, but post-insert lookup failed:`,
      lookupError.message
    );
    return {
      ...document,
      id,
      admin_name: "",
      edited_name: "",
    };
  }
}

export async function updateManageModuleRecord(moduleKey, id, input, context, uploadedFiles = "") {
  const { definition, record: current } = await findRecord(moduleKey, id, context);
  if (definition.allowEdit === false) {
    throw createError("Editing records is not available for this submodule.", 403);
  }
  const idField = getIdField(definition);
  const auditFields = getAuditFields(definition);
  const normalized = await normalizeRecord(moduleKey, input, current, context, uploadedFiles);
  const update = { ...normalized };
  if (auditFields.updatedDate) {
    update[auditFields.updatedDate] = dateTimeNow();
  }
  if (auditFields.updatedBy) {
    update[auditFields.updatedBy] = Number(context.adminId);
  }
  if (moduleKey === "video-gallery" && Number(normalized.is_default) === 1) {
    const currentIdentifier = getRecordIdentifier(definition, current);
    const excludeFilter = isObjectId(currentIdentifier)
      ? { _id: { $ne: current._id } }
      : { id: { $ne: parseId(currentIdentifier) } };
    await FrontPublicVideo.updateMany(
      { ...excludeFilter, is_default: 1 },
      { $set: { is_default: 0 } }
    );
  }
  const updateResult = await definition.model.updateOne(
    getRecordLocator(definition, getRecordIdentifier(definition, current)),
    { $set: update }
  );
  if (updateResult && updateResult.matchedCount > 0) {
    await removeChangedUploads(definition, current, normalized);
  }
  const currentId = getRecordIdentifier(definition, current);
  await logManageModuleActivity({
    definition,
    moduleKey,
    action: "Update",
    record: { ...current, ...update },
    recordId: currentId,
    context,
  });
  return getManageModuleRecord(moduleKey, currentId, context);
}

export async function softDeleteManageModuleRecord(moduleKey, id, context) {
  const { definition, record } = await findRecord(moduleKey, id, context);
  const deletedField = getDeletedField(definition);
  if (definition.supportsRecycle === false || !deletedField) {
    throw createError("Recycle and restore are not available for this submodule.", 403);
  }
  const idField = getIdField(definition);
  const auditFields = getAuditFields(definition);
  if (["acts-rules-category", "photo-gallery-category", "video-category", "reports-category", "circular-category"].includes(moduleKey)) {
    const childModel = moduleKey === "acts-rules-category"
      ? FrontPublicRulesActs
      : moduleKey === "photo-gallery-category"
        ? FrontGallery
        : moduleKey === "video-category"
          ? FrontPublicVideo
          : moduleKey === "reports-category"
            ? FrontPublicReports
            : FrontPublicCircular;
    const childCount = await childModel.countDocuments({ cat_id: record.cat_id });
    if (childCount > 0) {
      const label = moduleKey === "acts-rules-category"
        ? "Acts and Rules"
        : moduleKey === "photo-gallery-category"
          ? "Photo Gallery"
          : moduleKey === "video-category"
            ? "Video Gallery"
            : moduleKey === "reports-category"
              ? "Reports"
              : "Circular";
      throw createError(`This category is referenced by ${label} records and cannot be deleted.`, 409);
    }
  }
  await definition.model.updateOne(
    {
      ...getRecordLocator(definition, getRecordIdentifier(definition, record)),
      [deletedField]: 0,
    },
    {
      $set: {
        [deletedField]: 1,
        [auditFields.updatedBy]: Number(context.adminId),
        [auditFields.updatedDate]: dateTimeNow(),
      },
    }
  );
  const currentId = getRecordIdentifier(definition, record);
  await logManageModuleActivity({
    definition,
    moduleKey,
    action: "Delete",
    record,
    recordId: currentId,
    context,
  });
  return { id: currentId, [deletedField]: 1 };
}

export async function restoreManageModuleRecord(moduleKey, id, context) {
  const { definition, record } = await findRecord(moduleKey, id, context, {
    includeDeleted: true,
  });
  const deletedField = getDeletedField(definition);
  if (definition.supportsRecycle === false || !deletedField) {
    throw createError("Recycle and restore are not available for this submodule.", 403);
  }
  if (Number(record[deletedField]) !== 1) {
    throw createError("Only deleted records can be restored.", 409);
  }
  const idField = getIdField(definition);
  const auditFields = getAuditFields(definition);
  await definition.model.updateOne(
    {
      ...getRecordLocator(definition, getRecordIdentifier(definition, record)),
      [deletedField]: 1,
    },
    {
      $set: {
        [deletedField]: 0,
        [auditFields.updatedBy]: Number(context.adminId),
        [auditFields.updatedDate]: dateTimeNow(),
      },
    }
  );
  const currentId = getRecordIdentifier(definition, record);
  await logManageModuleActivity({
    definition,
    moduleKey,
    action: "Restore",
    record,
    recordId: currentId,
    context,
  });
  return { id: currentId, [deletedField]: 0 };
}

export async function permanentlyDeleteManageModuleRecord(moduleKey, id, context) {
  const { definition, record } = await findRecord(moduleKey, id, context, {
    includeDeleted: true,
  });
  const deletedField = getDeletedField(definition);
  const directDelete = definition.supportsRecycle === false &&
    definition.allowPermanentDelete === true;
  if (definition.allowDelete === false ||
    (!directDelete && (definition.supportsRecycle === false || !deletedField))) {
    throw createError("Permanent deletion is not available for this submodule.", 403);
  }
  if (!directDelete && Number(record[deletedField]) !== 1) {
    throw createError("Move the record to the Recycle Bin before permanently deleting it.", 409);
  }
  const idField = getIdField(definition);
  if (["acts-rules-category", "photo-gallery-category", "video-category", "reports-category", "circular-category"].includes(moduleKey)) {
    const childModel = moduleKey === "acts-rules-category"
      ? FrontPublicRulesActs
      : moduleKey === "photo-gallery-category"
        ? FrontGallery
        : moduleKey === "video-category"
          ? FrontPublicVideo
          : moduleKey === "reports-category"
            ? FrontPublicReports
            : FrontPublicCircular;
    const childCount = await childModel.countDocuments({ cat_id: record.cat_id });
    if (childCount > 0) {
      const label = moduleKey === "acts-rules-category"
        ? "Acts and Rules"
        : moduleKey === "photo-gallery-category"
          ? "Photo Gallery"
          : moduleKey === "video-category"
            ? "Video Gallery"
            : moduleKey === "reports-category"
              ? "Reports"
              : "Circular";
      throw createError(`This category is still referenced by ${label} records.`, 409);
    }
  }
  const deleteFilter = {
    ...getRecordLocator(definition, getRecordIdentifier(definition, record)),
  };
  if (!directDelete) deleteFilter[deletedField] = 1;
  const deleteResult = await definition.model.deleteOne(deleteFilter);
  if (deleteResult && deleteResult.deletedCount > 0) {
    await removeChangedUploads(definition, record, {});
  }
  const currentId = getRecordIdentifier(definition, record);
  await logManageModuleActivity({
    definition,
    moduleKey,
    action: "Permanent Delete",
    record,
    recordId: currentId,
    context,
  });
  return { id: currentId, deleted: true };
}

export async function updateManageModuleOrder(moduleKey, id, order, context) {
  const { definition, record } = await findRecord(moduleKey, id, context);
  if (!definition.orderField) {
    throw createError("Display ordering is not available for this submodule.", 400);
  }
  const orderPreference = Number(order);
  if (!Number.isSafeInteger(orderPreference) || orderPreference < 1) {
    throw createError("Order must be a positive whole number.");
  }
  const now = dateTimeNow();
  const orderField = definition.orderField;
  const idField = getIdField(definition);
  const auditFields = getAuditFields(definition);
  const update = {
    [orderField]: orderPreference,
    [auditFields.updatedBy]: Number(context.adminId),
    [auditFields.updatedDate]: now,
  };
  if (definition.orderModifiedDateField !== null) {
    update[definition.orderModifiedDateField || "order_modified_date"] = now;
  }
  await definition.model.updateOne(
    getRecordLocator(definition, getRecordIdentifier(definition, record)),
    { $set: update }
  );
  const currentId = getRecordIdentifier(definition, record);
  await logManageModuleActivity({
    definition,
    moduleKey,
    action: "Reorder",
    record,
    recordId: currentId,
    context,
  });
  return { id: currentId, [orderField]: orderPreference };
}
