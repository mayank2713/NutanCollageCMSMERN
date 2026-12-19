import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Counter from "../menu/counter.model.js";
import Admin from "../admin/admin.model.js";
import {
  createManageModuleRecord,
  getManageModuleDefinition,
  getManageModuleRecord,
  listManageModuleRecords,
  parseModuleDate,
  permanentlyDeleteManageModuleRecord,
  removeModuleAttachment,
  restoreManageModuleRecord,
  softDeleteManageModuleRecord,
  updateManageModuleRecord,
} from "./manageModule.service.js";
import {
  FrontPublicAdmitCard,
  FrontPublicModelpapers,
  FrontPublicStudent,
  FrontPublicVideo,
  FrontPublicVideoCategory,
  FrontPublicPhotoCategory,
  FrontPublicRulesActs,
  FrontPublicRulesActsCategory,
  FrontPublicReports,
  FrontPublicReportsCategory,
  FrontPublicCircular,
  FrontPublicCircularCategory,
  FrontPublicDownloads,
  FrontPublicSocial,
  FrontGallery,
} from "../frontMenu/frontMenuLookup.model.js";

const attachmentsDirectory = fileURLToPath(
  new URL("../../../uploads/files/", import.meta.url)
);

function query(value) {
  return {
    sort() { return this; },
    select() { return this; },
    skip() { return this; },
    limit() { return this; },
    lean: async () => value,
  };
}

function attachmentDatabase(referenced = false) {
  return {
    listCollections: () => ({
      toArray: async () => [{ name: "comm_other" }],
    }),
    collection: () => ({
      findOne: async () => referenced ? { _id: "shared-record" } : null,
    }),
  };
}

function useAttachmentDatabase(database) {
  const connection = FrontPublicAdmitCard.db;
  const hadOwnDatabase = Object.prototype.hasOwnProperty.call(connection, "db");
  const previousDatabase = connection.db;
  connection.db = database;
  return () => {
    if (hadOwnDatabase) connection.db = previousDatabase;
    else delete connection.db;
  };
}

function createFileRecord(overrides = {}) {
  return {
    id: 81,
    title_hi: "प्रवेश",
    title_en: "Admission",
    link_type: 1,
    url: "",
    attachment: "old-admit-card-test.pdf",
    archive_exp_date: new Date("2030-12-24T00:00:00.000Z"),
    status: 1,
    is_delete: 0,
    added_by: 0,
    edit_by: 0,
    ...overrides,
  };
}

function stubAdmitCardRecord(record, updateOne, deleteOne) {
  const originals = {
    findOne: FrontPublicAdmitCard.findOne,
    updateOne: FrontPublicAdmitCard.updateOne,
    deleteOne: FrontPublicAdmitCard.deleteOne,
  };
  FrontPublicAdmitCard.findOne = () => query(record);
  if (updateOne) FrontPublicAdmitCard.updateOne = updateOne;
  if (deleteOne) FrontPublicAdmitCard.deleteOne = deleteOne;
  return () => {
    FrontPublicAdmitCard.findOne = originals.findOne;
    FrontPublicAdmitCard.updateOne = originals.updateOne;
    FrontPublicAdmitCard.deleteOne = originals.deleteOne;
  };
}

async function createAttachmentFixture(filename) {
  await fs.mkdir(attachmentsDirectory, { recursive: true });
  const filePath = path.join(attachmentsDirectory, filename);
  await fs.writeFile(filePath, "test-owned attachment");
  return filePath;
}

test("Batch 3 modules map to their original collections and sort fields", () => {
  const expected = {
    "examination-services": ["comm_excellence", 351, "sort_order"],
    "important-dates": ["home_features", 350, "sort_order"],
    statistics: ["comm_statistics", 352, "sort_order"],
    "admin-news": ["comm_news", 325, "order_preference"],
    "whats-new": ["tbl_whats_new", 20, "order_preference"],
    rti: ["comm_rti", 332, "order_preference"],
  };

  for (const [moduleKey, [collection, menuId, orderField]] of Object.entries(expected)) {
    const definition = getManageModuleDefinition(moduleKey);
    assert.equal(definition.model.collection.name, collection);
    assert.equal(definition.menuId, menuId);
    assert.equal(definition.orderField, orderField);
  }
});

test("Batch 8 modules map to their original tables, menu IDs, and field capabilities", () => {
  const expected = {
    "message-board": ["comm_messages", 320, "is_delete"],
    "important-websites": ["comm_important_website", 330, "is_delete"],
    "important-links": ["comm_important_links", 331, "is_delete"],
    "media-library": ["comm_media", 28, null],
    "user-manual": ["tbl_user_manual", 27, null],
  };

  for (const [moduleKey, [collection, menuId, deletedField]] of Object.entries(expected)) {
    const definition = getManageModuleDefinition(moduleKey);
    assert.equal(definition.model.collection.name, collection);
    assert.equal(definition.menuId, menuId);
    assert.equal(
      Object.prototype.hasOwnProperty.call(definition, "deletedField")
        ? definition.deletedField
        : "is_delete",
      deletedField,
    );
  }
  assert.equal(getManageModuleDefinition("user-manual").auditFields.createdBy, "created_by");
  assert.equal(getManageModuleDefinition("user-manual").supportsRecycle, false);
  assert.equal(getManageModuleDefinition("media-library").allowEdit, false);
});

test("Batch 9 modules map to their original tables, menu IDs, and workflows", () => {
  const expected = {
    slider: ["tbl_sliders", 19, "is_delete", false],
    tender: ["comm_tender", 342, "is_delete", false],
    feedback: ["comm_feedback", 333, null, true],
    "explore-departments": ["comm_explore_departments", 360, "is_delete", false],
    "college-stats": ["comm_collegestats", 361, "is_delete", false],
    testimonials: ["comm_testimonials", 362, "is_delete", false],
  };

  for (const [moduleKey, [collection, menuId, deletedField, readOnly]] of Object.entries(expected)) {
    const definition = getManageModuleDefinition(moduleKey);
    assert.equal(definition.model.collection.name, collection);
    assert.equal(definition.menuId, menuId);
    assert.equal(
      Object.prototype.hasOwnProperty.call(definition, "deletedField")
        ? definition.deletedField
        : "is_delete",
      deletedField
    );
    assert.equal(definition.readOnly === true, readOnly);
  }
});

test("Social Links map to the original table and support link-only updates", async () => {
  const definition = getManageModuleDefinition("social-links");
  assert.equal(definition.model.collection.name, "comm_social");
  assert.equal(definition.menuId, 343);
  assert.equal(definition.allowCreate, false);
  assert.equal(definition.allowDelete, false);
  assert.equal(definition.supportsRecycle, false);

  const originalFindOne = FrontPublicSocial.findOne;
  FrontPublicSocial.findOne = () => query({
    id: 1,
    name: "Facebook",
    location: "bx bxl-facebook",
    link: "https://facebook.com",
  });

  try {
    await assert.rejects(
      updateManageModuleRecord(
        "social-links",
        "1",
        { link: "javascript:alert(1)" },
        { roleId: 1, roleName: "SUPER ADMIN", adminId: 1 }
      ),
      /HTTP or HTTPS/
    );
  } finally {
    FrontPublicSocial.findOne = originalFindOne;
  }
});

test("Batch 8 external-link modules reject unsafe schemes", async () => {
  await assert.rejects(
    createManageModuleRecord(
      "important-links",
      {
        title_hi: "लिंक",
        title_en: "Link",
        url: "javascript:alert(1)",
        status: "1",
      },
      { adminId: 5, roleId: 1 },
    ),
    /site-relative path/
  );
  await assert.rejects(
    createManageModuleRecord(
      "important-websites",
      {
        title_hi: "वेबसाइट",
        title_en: "Website",
        url: "data:text/html,test",
        status: "1",
      },
      { adminId: 5, roleId: 1 },
    ),
    /site-relative path/
  );
});

test("Batch 4 modules map to original collections, menu IDs, and primary keys", () => {
  const expected = {
    "acts-rules-category": ["comm_rules_acts_category", 323, "cat_id", "cat_status", null],
    "acts-rules": ["comm_rules_acts", 322, "id", "status", "order_preference"],
    "admit-card": ["comm_admitcard", 353, "id", "status", "order_preference"],
    "photo-gallery-category": ["tbl_photo_gallery_category", 327, "cat_id", "cat_status", null],
    "photo-gallery": ["tbl_photo_gallery", 326, "id", "status", "order_preference"],
    "student-corner": ["comm_student", 355, "id", "status", "order_preference"],
    "time-table": ["comm_timetable", 354, "id", "status", "order_preference"],
    syllabus: ["comm_syllabus", 356, "id", "status", "order_preference"],
    results: ["comm_results", 357, "id", "status", "order_preference"],
  };

  for (const [moduleKey, [collection, menuId, idField, statusField, orderField]] of Object.entries(expected)) {
    const definition = getManageModuleDefinition(moduleKey);
    assert.equal(definition.model.collection.name, collection);
    assert.equal(definition.menuId, menuId);
    assert.equal(definition.idField || "id", idField);
    assert.equal(definition.statusField || "status", statusField);
    assert.equal(definition.orderField, orderField);
  }
});

test("Admit Card creation returns and refreshes the newly inserted legacy id", async () => {
  const originalFindOne = FrontPublicAdmitCard.findOne;
  const originalCreate = FrontPublicAdmitCard.create;
  const originalCounterUpdate = Counter.findOneAndUpdate;
  const originalAdminFind = Admin.find;
  let createdDocument;

  FrontPublicAdmitCard.findOne = (filter) => {
    if (!filter) return query({ id: 3 });
    if (filter.id === 4) {
      return query({
        id: 4,
        title_hi: "नया",
        title_en: "New",
        link_type: 1,
        attachment: "new-admit-card.pdf",
        archive_exp_date: new Date("2030-12-24T00:00:00.000Z"),
        status: 1,
        is_delete: 0,
        added_by: 1,
      });
    }
    return query(null);
  };
  FrontPublicAdmitCard.create = async (document) => {
    createdDocument = document;
    return document;
  };
  Counter.findOneAndUpdate = (_filter, update) =>
    query({
      sequence_value: update.$inc ? 4 : 4,
    });
  Admin.find = () => query([]);

  try {
    const result = await createManageModuleRecord(
      "admit-card",
      {
        title_hi: "नया",
        title_en: "New",
        link_type: "1",
        archive_date: "2030-12-24",
        status: "1",
      },
      { adminId: 1, roleId: 1, roleName: "SUPER ADMIN" },
      "new-admit-card.pdf"
    );
    assert.equal(createdDocument.id, 4);
    assert.equal(createdDocument.attachment, "new-admit-card.pdf");
    assert.equal(result.id, 4);
    assert.equal(result.title_en, "New");
  } finally {
    FrontPublicAdmitCard.findOne = originalFindOne;
    FrontPublicAdmitCard.create = originalCreate;
    Counter.findOneAndUpdate = originalCounterUpdate;
    Admin.find = originalAdminFind;
  }
});

test("Admit Card creation remains successful when post-insert lookup fails", async () => {
  const originalFindOne = FrontPublicAdmitCard.findOne;
  const originalCreate = FrontPublicAdmitCard.create;
  const originalCounterUpdate = Counter.findOneAndUpdate;
  const originalAdminFind = Admin.find;
  const originalConsoleError = console.error;
  let loggedError = false;
  let insertCommitted = false;

  FrontPublicAdmitCard.findOne = () => {
    if (!insertCommitted) return query(null);
    throw new Error("temporary post-create lookup failure");
  };
  FrontPublicAdmitCard.create = async (document) => {
    insertCommitted = true;
    return document;
  };
  Counter.findOneAndUpdate = (_filter, update) =>
    query({
      sequence_value: update.$inc ? 5 : 5,
    });
  Admin.find = () => query([]);
  console.error = (...args) => {
    if (String(args[0]).includes("insert committed")) loggedError = true;
  };

  try {
    const result = await createManageModuleRecord(
      "admit-card",
      {
        title_hi: "सफल",
        title_en: "Committed",
        link_type: "1",
        archive_date: "2030-12-24",
        status: "1",
      },
      { adminId: 1, roleId: 1, roleName: "SUPER ADMIN" },
      "committed-admit-card.pdf"
    );
    assert.equal(result.id, 5);
    assert.equal(result.title_en, "Committed");
    assert.equal(result.attachment, "committed-admit-card.pdf");
    assert.equal(loggedError, true);
  } finally {
    FrontPublicAdmitCard.findOne = originalFindOne;
    FrontPublicAdmitCard.create = originalCreate;
    Counter.findOneAndUpdate = originalCounterUpdate;
    Admin.find = originalAdminFind;
    console.error = originalConsoleError;
  }
});

test("Admit Cards without legacy id fields can be fetched and soft-deleted by MongoDB ObjectId", async () => {
  const originalFindOne = FrontPublicAdmitCard.findOne;
  const originalUpdateOne = FrontPublicAdmitCard.updateOne;
  const objectId = "507f1f77bcf86cd799439011";
  const record = {
    _id: objectId,
    title_hi: "प्रवेश पत्र",
    title_en: "Admit Card",
    is_delete: 0,
  };
  let capturedFilter;

  FrontPublicAdmitCard.findOne = (filter) => {
    capturedFilter = filter;
    return query(record);
  };
  FrontPublicAdmitCard.updateOne = async (filter, update) => {
    capturedFilter = filter;
    return { matchedCount: 1, modifiedCount: 1, ...update };
  };

  try {
    const found = await getManageModuleRecord(
      "admit-card",
      objectId,
      { adminId: 1, roleId: 1 }
    );
    assert.equal(found.id, objectId);

    const deleted = await softDeleteManageModuleRecord(
      "admit-card",
      objectId,
      { adminId: 1, roleId: 1 }
    );
    assert.equal(deleted.id, objectId);
    assert.equal(deleted.is_delete, 1);
  } finally {
    FrontPublicAdmitCard.findOne = originalFindOne;
    FrontPublicAdmitCard.updateOne = originalUpdateOne;
  }
});

test("Admit Cards without legacy id fields can be updated and restored by MongoDB ObjectId", async () => {
  const originalFindOne = FrontPublicAdmitCard.findOne;
  const originalUpdateOne = FrontPublicAdmitCard.updateOne;
  const objectId = "507f1f77bcf86cd799439012";
  let deleted = false;
  const record = {
    _id: objectId,
    title_hi: "पुराना",
    title_en: "Existing",
    link_type: 1,
    url: "",
    attachment: "existing.pdf",
    archive_exp_date: new Date("2030-12-24T00:00:00.000Z"),
    status: 1,
    is_delete: 0,
  };

  FrontPublicAdmitCard.findOne = (filter) => {
    const includeDeleted = filter.is_delete === undefined;
    return query(includeDeleted ? { ...record, is_delete: deleted ? 1 : 0 } : record);
  };
  FrontPublicAdmitCard.updateOne = async (_filter, update) => {
    if (Object.prototype.hasOwnProperty.call(update.$set, "is_delete")) {
      deleted = update.$set.is_delete === 1;
    }
    return { matchedCount: 1, modifiedCount: 1 };
  };

  try {
    const updated = await updateManageModuleRecord(
      "admit-card",
      objectId,
      {
        title_hi: "नया",
        title_en: "Updated",
        link_type: "1",
        archive_date: "2030-12-24",
        status: "1",
      },
      { adminId: 1, roleId: 1 },
      ""
    );
    assert.equal(updated.id, objectId);

    await softDeleteManageModuleRecord(
      "admit-card",
      objectId,
      { adminId: 1, roleId: 1 }
    );
    assert.equal(deleted, true);

    const restored = await restoreManageModuleRecord(
      "admit-card",
      objectId,
      { adminId: 1, roleId: 1 }
    );
    assert.equal(restored.id, objectId);
    assert.equal(restored.is_delete, 0);
  } finally {
    FrontPublicAdmitCard.findOne = originalFindOne;
    FrontPublicAdmitCard.updateOne = originalUpdateOne;
  }
});

test("Batch 6 source-backed modules map to their legacy collections and ordering", () => {
  const expected = {
    academic: ["comm_academic", 358, "order_preference"],
    "model-papers": ["comm_modelpapers", 359, "order_preference"],
    "video-category": ["comm_video_gallery_category", 329, null],
    "video-gallery": ["comm_video_gallery", 328, "order_preference"],
  };

  for (const [moduleKey, [collection, menuId, orderField]] of Object.entries(expected)) {
    const definition = getManageModuleDefinition(moduleKey);
    assert.equal(definition.model.collection.name, collection);
    assert.equal(definition.menuId, menuId);
    assert.equal(definition.orderField, orderField);
  }
});

test("Batch 7 modules map to their original tables, menu IDs, keys, and order fields", () => {
  const expected = {
    "reports-category": ["comm_reports_category", 335, "cat_id", "cat_status", null],
    reports: ["comm_reports", 337, "id", "status", "order_preference"],
    "circular-category": ["comm_circular_category", 321, "cat_id", "cat_status", null],
    circular: ["comm_circulars", 319, "id", "status", "order_preference"],
    downloads: ["comm_forms_download", 21, "id", "status", "order_preference"],
  };

  for (const [moduleKey, [collection, menuId, idField, statusField, orderField]] of Object.entries(expected)) {
    const definition = getManageModuleDefinition(moduleKey);
    assert.equal(definition.model.collection.name, collection);
    assert.equal(definition.menuId, menuId);
    assert.equal(definition.idField || "id", idField);
    assert.equal(definition.statusField || "status", statusField);
    assert.equal(definition.orderField, orderField);
  }
});

test("Reports reject missing or inactive categories", async () => {
  const originalFindOne = FrontPublicReportsCategory.findOne;
  FrontPublicReportsCategory.findOne = () => query(null);

  try {
    await assert.rejects(
      createManageModuleRecord(
        "reports",
        {
          cat_id: "99",
          title_hi: "रिपोर्ट",
          title_en: "Report",
          archive_date: "2030-12-31",
          status: "0",
        },
        { adminId: 5, roleId: 1 },
        "report.pdf"
      ),
      /active Reports category/
    );
  } finally {
    FrontPublicReportsCategory.findOne = originalFindOne;
  }
});

test("Downloads reject unsafe URL schemes", async () => {
  await assert.rejects(
    createManageModuleRecord(
      "downloads",
      {
        title_hi: "डाउनलोड",
        title_en: "Download",
        link_type: "2",
        url: "javascript:alert(1)",
        archive_date: "2030-12-31",
        status: "1",
      },
      { adminId: 5, roleId: 1 }
    ),
    /HTTP\(S\) URL or a site-relative path/
  );
});

test("category listing filters by cat_status and exposes cat_id as the shared row ID", async () => {
  const originalFind = FrontPublicRulesActsCategory.find;
  const originalCount = FrontPublicRulesActsCategory.countDocuments;
  let filter;
  FrontPublicRulesActsCategory.find = (value) => {
    filter = value;
    return query([{
      cat_id: 7,
      cat_title_en: "Category",
      cat_status: 1,
      is_delete: 0,
    }]);
  };
  FrontPublicRulesActsCategory.countDocuments = async () => 1;

  try {
    const result = await listManageModuleRecords(
      "acts-rules-category",
      { status: "1", page: "1" },
      { adminId: 3, roleId: 1 }
    );
    assert.ok(filter.$and.some((condition) => condition.cat_status === 1));
    assert.equal(result.data[0].id, 7);
    assert.equal(result.data[0].cat_id, 7);
  } finally {
    FrontPublicRulesActsCategory.find = originalFind;
    FrontPublicRulesActsCategory.countDocuments = originalCount;
  }
});

test("category cannot be deactivated while published Acts and Rules still reference it", async () => {
  const originals = {
    findOne: FrontPublicRulesActsCategory.findOne,
    count: FrontPublicRulesActs.countDocuments,
    update: FrontPublicRulesActsCategory.updateOne,
  };
  const current = {
    cat_id: 4,
    cat_title_hi: "श्रेणी",
    cat_title_en: "Category",
    cat_status: 1,
    is_delete: 0,
    added_by: 5,
  };
  FrontPublicRulesActsCategory.findOne = (filter) =>
    query(filter.$or ? null : current);
  FrontPublicRulesActs.countDocuments = async () => 1;
  FrontPublicRulesActsCategory.updateOne = async () => {
    throw new Error("Category should not be updated.");
  };

  try {
    await assert.rejects(
      updateManageModuleRecord(
        "acts-rules-category",
        4,
        { cat_title_hi: "श्रेणी", cat_title_en: "Category", status: "0" },
        { adminId: 5, roleId: 1 }
      ),
      (error) => error.statusCode === 409
    );
  } finally {
    FrontPublicRulesActsCategory.findOne = originals.findOne;
    FrontPublicRulesActs.countDocuments = originals.count;
    FrontPublicRulesActsCategory.updateOne = originals.update;
  }
});

test("Acts and Rules creation rejects an inactive or missing category", async () => {
  const originalFindOne = FrontPublicRulesActsCategory.findOne;
  FrontPublicRulesActsCategory.findOne = () => query(null);

  try {
    await assert.rejects(
      createManageModuleRecord(
        "acts-rules",
        {
          cat_id: "99",
          title_hi: "अधिनियम",
          title_en: "Act",
          archive_date: "2026-12-24",
          status: "0",
        },
        { adminId: 5, roleId: 1 },
        "act.pdf"
      ),
      /active Acts Rules category/
    );
  } finally {
    FrontPublicRulesActsCategory.findOne = originalFindOne;
  }
});

test("Acts and Rules updates preserve and update the original is_new field", async () => {
  const originals = {
    findOne: FrontPublicRulesActs.findOne,
    updateOne: FrontPublicRulesActs.updateOne,
    categoryFindOne: FrontPublicRulesActsCategory.findOne,
    categoryFind: FrontPublicRulesActsCategory.find,
  };
  const current = {
    id: 1,
    cat_id: 1,
    title_hi: "अधिनियम",
    title_en: "Act",
    attachment: "act.pdf",
    archive_exp_date: new Date("2026-12-24T00:00:00+05:30"),
    publishdateext: new Date("2026-12-17T00:00:00+05:30"),
    status: 1,
    is_delete: 0,
    is_new: 0,
  };
  let updatedFields = null;
  FrontPublicRulesActs.findOne = () => query(current);
  FrontPublicRulesActs.updateOne = async (_filter, update) => {
    updatedFields = update.$set;
  };
  FrontPublicRulesActsCategory.findOne = () => query({ cat_id: 1 });
  FrontPublicRulesActsCategory.find = () => query([{
    cat_id: 1,
    cat_title_hi: "अधिनियम",
    cat_title_en: "Act",
  }]);

  try {
    await updateManageModuleRecord(
      "acts-rules",
      1,
      {
        cat_id: "1",
        title_hi: "अधिनियम",
        title_en: "Act",
        archive_date: "2026-12-24",
        publish_date: "2026-12-17",
        status: "1",
        is_new: true,
      },
      { adminId: 5, roleId: 1 },
      ""
    );
    assert.equal(updatedFields.is_new, 1);
  } finally {
    FrontPublicRulesActs.findOne = originals.findOne;
    FrontPublicRulesActs.updateOne = originals.updateOne;
    FrontPublicRulesActsCategory.findOne = originals.categoryFindOne;
    FrontPublicRulesActsCategory.find = originals.categoryFind;
  }
});

test("Model Papers updates preserve optional file behavior and persist is_new", async () => {
  const originals = {
    findOne: FrontPublicModelpapers.findOne,
    updateOne: FrontPublicModelpapers.updateOne,
  };
  const current = {
    id: 21,
    title_hi: "मॉडल पेपर",
    title_en: "Model Paper",
    link_type: 1,
    attachment: "",
    url: "",
    archive_exp_date: new Date("2030-12-24T00:00:00.000Z"),
    is_new: 0,
    status: 0,
    is_delete: 0,
    added_by: 0,
    edit_by: 0,
    order_preference: 1,
  };
  let update;
  FrontPublicModelpapers.findOne = () => query(current);
  FrontPublicModelpapers.updateOne = async (_filter, change) => {
    update = change.$set;
    return { matchedCount: 1 };
  };

  try {
    await updateManageModuleRecord(
      "model-papers",
      21,
      {
        title_hi: "मॉडल पेपर",
        title_en: "Model Paper",
        link_type: "1",
        archive_date: "2030-12-24",
        is_new: "1",
        status: "0",
      },
      { adminId: 0, roleId: 1 }
    );
    assert.equal(update.attachment, "");
    assert.equal(update.is_new, 1);
    assert.equal(update.link_type, 1);
  } finally {
    FrontPublicModelpapers.findOne = originals.findOne;
    FrontPublicModelpapers.updateOne = originals.updateOne;
  }
});

test("Video Gallery update validates category and persists homepage default", async () => {
  const originals = {
    findOne: FrontPublicVideo.findOne,
    updateOne: FrontPublicVideo.updateOne,
    updateMany: FrontPublicVideo.updateMany,
    categoryFindOne: FrontPublicVideoCategory.findOne,
    categoryFind: FrontPublicVideoCategory.find,
  };
  const current = {
    id: 14,
    cat_id: 4,
    title_hi: "वीडियो",
    title_en: "Video",
    type: 1,
    attachment: "video.mp4",
    url: "",
    publishdateext: new Date("2026-01-02T00:00:00.000Z"),
    status: 0,
    is_default: 0,
    order_preference: 1,
    is_delete: 0,
    added_by: 0,
    edit_by: 0,
  };
  let update;
  let clearedExistingDefault = false;
  FrontPublicVideo.findOne = () => query(current);
  FrontPublicVideo.updateOne = async (_filter, change) => {
    update = change.$set;
    return { matchedCount: 1 };
  };
  FrontPublicVideo.updateMany = async () => {
    clearedExistingDefault = true;
    return { modifiedCount: 1 };
  };
  FrontPublicVideoCategory.findOne = () => query({ cat_id: 4 });
  FrontPublicVideoCategory.find = () => query([
    { cat_id: 4, cat_title_hi: "सामान्य", cat_title_en: "General" },
  ]);

  try {
    await updateManageModuleRecord(
      "video-gallery",
      14,
      {
        cat_id: "4",
        title_hi: "वीडियो",
        title_en: "Video",
        type: "1",
        publish_date: "",
        is_default: "1",
        status: "0",
      },
      { adminId: 0, roleId: 1 }
    );
    assert.equal(update.cat_id, 4);
    assert.equal(update.is_default, 1);
    assert.equal(clearedExistingDefault, true);
  } finally {
    FrontPublicVideo.findOne = originals.findOne;
    FrontPublicVideo.updateOne = originals.updateOne;
    FrontPublicVideo.updateMany = originals.updateMany;
    FrontPublicVideoCategory.findOne = originals.categoryFindOne;
    FrontPublicVideoCategory.find = originals.categoryFind;
  }
});

test("manage module dates preserve India-local calendar and time values", () => {
  const date = parseModuleDate("2026-03-19", "Archive date", {
    dateOnly: true,
  });
  const dateTime = parseModuleDate("2026-07-15T14:00", "Start date", {
    dateOnly: false,
  });

  assert.equal(date.toISOString(), "2026-03-18T18:30:00.000Z");
  assert.equal(dateTime.toISOString(), "2026-07-15T08:30:00.000Z");
});

test("manage module dates reject impossible calendar and time values", () => {
  assert.throws(
    () => parseModuleDate("2026-02-31", "Archive date", { dateOnly: true }),
    /valid date/
  );
  assert.throws(
    () => parseModuleDate("2026-07-15T25:00", "Start date"),
    /valid date/
  );
});

test("unreferenced attachments are removed from the approved directory", async () => {
  const filename = `cleanup-unreferenced-${randomUUID()}.pdf`;
  const filePath = await createAttachmentFixture(filename);
  try {
    assert.equal(await removeModuleAttachment(filename, {
      database: attachmentDatabase(),
    }), true);
    await assert.rejects(fs.access(filePath), { code: "ENOENT" });
  } finally {
    await fs.rm(filePath, { force: true });
  }
});

test("shared attachments remain when another collection references them", async () => {
  const filename = `cleanup-shared-${randomUUID()}.pdf`;
  const filePath = await createAttachmentFixture(filename);
  try {
    assert.equal(await removeModuleAttachment(filename, {
      database: attachmentDatabase(true),
    }), false);
    await fs.access(filePath);
  } finally {
    await fs.rm(filePath, { force: true });
  }
});

test("replacing an unshared Admit Card attachment removes the old file", async () => {
  const filename = `cleanup-replace-${randomUUID()}.pdf`;
  const filePath = await createAttachmentFixture(filename);
  const record = createFileRecord({ attachment: filename });
  const restoreModel = stubAdmitCardRecord(record, async () => ({ matchedCount: 1 }));
  const restoreDatabase = useAttachmentDatabase(attachmentDatabase());

  try {
    await updateManageModuleRecord(
      "admit-card",
      record.id,
      {
        title_hi: record.title_hi,
        title_en: record.title_en,
        link_type: "1",
        archive_date: "2030-12-24",
        status: "1",
      },
      { adminId: 1, roleId: 1 },
      "replacement.pdf"
    );
    await assert.rejects(fs.access(filePath), { code: "ENOENT" });
  } finally {
    restoreDatabase();
    restoreModel();
    await fs.rm(filePath, { force: true });
  }
});

test("permanent deletion preserves an attachment shared by another record", async () => {
  const filename = `cleanup-shared-delete-${randomUUID()}.pdf`;
  const filePath = await createAttachmentFixture(filename);
  const record = createFileRecord({ attachment: filename, is_delete: 1 });
  const restoreModel = stubAdmitCardRecord(
    record,
    null,
    async () => ({ deletedCount: 1 })
  );
  const restoreDatabase = useAttachmentDatabase(attachmentDatabase(true));

  try {
    await permanentlyDeleteManageModuleRecord(
      "admit-card",
      record.id,
      { adminId: 1, roleId: 1 }
    );
    await fs.access(filePath);
  } finally {
    restoreDatabase();
    restoreModel();
    await fs.rm(filePath, { force: true });
  }
});

test("missing attachments are ignored without logging a cleanup failure", async () => {
  const filename = `cleanup-missing-${randomUUID()}.pdf`;
  const messages = [];
  assert.equal(await removeModuleAttachment(filename, {
    database: attachmentDatabase(),
    logger: { warn: (message) => messages.push(message), error: (message) => messages.push(message) },
  }), false);
  assert.deepEqual(messages, []);
});

test("invalid attachment paths are rejected without touching outside files", async () => {
  const filename = `cleanup-invalid-${randomUUID()}.pdf`;
  const filePath = await createAttachmentFixture(filename);
  const outsideFilePath = path.resolve(attachmentsDirectory, "..", filename);
  try {
    await fs.writeFile(outsideFilePath, "test-owned outside file");
    const messages = [];
    assert.equal(await removeModuleAttachment(path.join("..", filename), {
      database: attachmentDatabase(),
      logger: { warn: (message) => messages.push(message), error: (message) => messages.push(message) },
    }), false);
    assert.equal(messages.length, 1);
    await fs.access(filePath);
    await fs.access(outsideFilePath);
  } finally {
    await fs.rm(filePath, { force: true });
    await fs.rm(outsideFilePath, { force: true });
  }
});

test("failed database updates leave the existing attachment intact", async () => {
  const filename = `cleanup-update-failure-${randomUUID()}.pdf`;
  const filePath = await createAttachmentFixture(filename);
  const record = createFileRecord({ attachment: filename });
  const restoreModel = stubAdmitCardRecord(record, async () => {
    throw new Error("database update failed");
  });

  try {
    await assert.rejects(
      updateManageModuleRecord(
        "admit-card",
        record.id,
        {
          title_hi: record.title_hi,
          title_en: record.title_en,
          link_type: "1",
          archive_date: "2030-12-24",
          status: "1",
        },
        { adminId: 1, roleId: 1 },
        "replacement.pdf"
      ),
      /database update failed/
    );
    await fs.access(filePath);
  } finally {
    restoreModel();
    await fs.rm(filePath, { force: true });
  }
});

test("failed database deletions leave the existing attachment intact", async () => {
  const filename = `cleanup-delete-failure-${randomUUID()}.pdf`;
  const filePath = await createAttachmentFixture(filename);
  const record = createFileRecord({ attachment: filename, is_delete: 1 });
  const restoreModel = stubAdmitCardRecord(record, null, async () => {
    throw new Error("database deletion failed");
  });

  try {
    await assert.rejects(
      permanentlyDeleteManageModuleRecord(
        "admit-card",
        record.id,
        { adminId: 1, roleId: 1 }
      ),
      /database deletion failed/
    );
    await fs.access(filePath);
  } finally {
    restoreModel();
    await fs.rm(filePath, { force: true });
  }
});

test("cleanup failures after a successful database update are logged and contained", async () => {
  const filename = `cleanup-failure-directory-${randomUUID()}`;
  const filePath = path.join(attachmentsDirectory, filename);
  await fs.mkdir(filePath);
  const record = createFileRecord({ attachment: filename });
  const restoreModel = stubAdmitCardRecord(record, async () => ({ matchedCount: 1 }));
  const restoreDatabase = useAttachmentDatabase(attachmentDatabase());
  const messages = [];
  const originalConsoleError = console.error;
  console.error = (...args) => messages.push(args);

  try {
    await updateManageModuleRecord(
      "admit-card",
      record.id,
      {
        title_hi: record.title_hi,
        title_en: record.title_en,
        link_type: "1",
        archive_date: "2030-12-24",
        status: "1",
      },
      { adminId: 1, roleId: 1 },
      "replacement.pdf"
    );
    assert.equal(messages.length, 1);
    assert.match(messages[0][0], /Unable to remove an unreferenced Manage Modules attachment/);
    await fs.access(filePath);
  } finally {
    console.error = originalConsoleError;
    restoreDatabase();
    restoreModel();
    await fs.rmdir(filePath);
  }
});

test("photo gallery uploads are cleaned only from the approved gallery directory", async () => {
  const filename = `cleanup-gallery-${randomUUID()}.png`;
  const galleryDirectory = fileURLToPath(new URL("../../../uploads/gallery/", import.meta.url));
  const filePath = path.join(galleryDirectory, filename);
  await fs.mkdir(galleryDirectory, { recursive: true });
  await fs.writeFile(filePath, "test-owned gallery image");
  try {
    assert.equal(await removeModuleAttachment(filename, {
      database: attachmentDatabase(),
      directory: "gallery",
    }), true);
    await assert.rejects(fs.access(filePath), { code: "ENOENT" });
    assert.equal(await removeModuleAttachment(filename, {
      database: attachmentDatabase(),
      directory: "outside",
      logger: { warn() {}, error() {} },
    }), false);
  } finally {
    await fs.rm(filePath, { force: true });
  }
});

test("Student Corner URL updates preserve the source fields and validate link type", async () => {
  const current = {
    id: 8,
    title_hi: "छात्र सूचना",
    title_en: "Student notice",
    link_type: 2,
    url: "https://example.edu/old.pdf",
    attachment: "",
    archive_exp_date: new Date("2030-12-24T00:00:00.000Z"),
    status: 1,
    is_delete: 0,
    added_by: 0,
    edit_by: 0,
    is_new: 0,
  };
  const originals = {
    findOne: FrontPublicStudent.findOne,
    updateOne: FrontPublicStudent.updateOne,
  };
  let updatedFields;
  FrontPublicStudent.findOne = () => query(current);
  FrontPublicStudent.updateOne = async (_filter, update) => {
    updatedFields = update.$set;
    return { matchedCount: 1 };
  };

  try {
    await updateManageModuleRecord(
      "student-corner",
      current.id,
      {
        title_hi: current.title_hi,
        title_en: current.title_en,
        link_type: "2",
        url: "https://example.edu/new.pdf",
        archive_date: "2030-12-24",
        status: "1",
      },
      { adminId: 1, roleId: 1 }
    );
    assert.equal(updatedFields.link_type, 2);
    assert.equal(updatedFields.url, "https://example.edu/new.pdf");
    assert.equal(updatedFields.attachment, "");
    await assert.rejects(
      updateManageModuleRecord(
        "student-corner",
        current.id,
        {
          title_hi: current.title_hi,
          title_en: current.title_en,
          link_type: "2",
          url: "javascript:alert(1)",
          archive_date: "2030-12-24",
          status: "1",
        },
        { adminId: 1, roleId: 1 }
      ),
      /HTTP\(S\) URL or a site-relative path/
    );
  } finally {
    FrontPublicStudent.findOne = originals.findOne;
    FrontPublicStudent.updateOne = originals.updateOne;
  }
});

test("Photo Gallery rejects inactive categories and protects referenced categories from deletion", async () => {
  const originalCategoryFindOne = FrontPublicPhotoCategory.findOne;
  const originalCategoryCount = FrontGallery.countDocuments;
  const originalCategoryUpdate = FrontPublicPhotoCategory.updateOne;
  const currentCategory = {
    cat_id: 1,
    cat_title_hi: "सामान्य",
    cat_title_en: "General",
    cat_status: 1,
    is_delete: 0,
    added_by: 0,
    edit_by: 0,
  };
  FrontPublicPhotoCategory.findOne = (filter) =>
    query(filter.$or ? null : filter.cat_id === 1 ? currentCategory : null);
  FrontGallery.countDocuments = async () => 1;
  FrontPublicPhotoCategory.updateOne = async () => {
    throw new Error("Referenced category must not be changed.");
  };

  try {
    await assert.rejects(
      createManageModuleRecord(
        "photo-gallery",
        {
          cat_id: "99",
          title_hi: "चित्र",
          title_en: "Photo",
          status: "1",
        },
        { adminId: 1, roleId: 1 },
        "photo.png"
      ),
      /active Photo Gallery category/
    );
    await assert.rejects(
      softDeleteManageModuleRecord(
        "photo-gallery-category",
        1,
        { adminId: 1, roleId: 1 }
      ),
      (error) => error.statusCode === 409
    );
  } finally {
    FrontPublicPhotoCategory.findOne = originalCategoryFindOne;
    FrontGallery.countDocuments = originalCategoryCount;
    FrontPublicPhotoCategory.updateOne = originalCategoryUpdate;
  }
});

test("Video category deletion is blocked while any video references the category", async () => {
  const originals = {
    categoryFindOne: FrontPublicVideoCategory.findOne,
    videoCount: FrontPublicVideo.countDocuments,
    categoryUpdate: FrontPublicVideoCategory.updateOne,
  };
  const currentCategory = {
    cat_id: 4,
    cat_title_hi: "सामान्य",
    cat_title_en: "General",
    cat_status: 1,
    is_delete: 0,
    added_by: 0,
  };
  FrontPublicVideoCategory.findOne = () => query(currentCategory);
  FrontPublicVideo.countDocuments = async (filter) => {
    assert.deepEqual(filter, { cat_id: 4 });
    return 1;
  };
  FrontPublicVideoCategory.updateOne = async () => {
    throw new Error("Referenced category must not be deleted.");
  };

  try {
    await assert.rejects(
      softDeleteManageModuleRecord(
        "video-category",
        4,
        { adminId: 0, roleId: 1 }
      ),
      (error) => error.statusCode === 409
    );
  } finally {
    FrontPublicVideoCategory.findOne = originals.categoryFindOne;
    FrontPublicVideo.countDocuments = originals.videoCount;
    FrontPublicVideoCategory.updateOne = originals.categoryUpdate;
  }
});
