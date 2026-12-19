import sanitizeHtml from "sanitize-html";
import Admin from "../admin/admin.model.js";
import Counter from "../menu/counter.model.js";
import {
  FrontPublicContact,
  FrontPublicContactCategory,
  FrontPublicContactDesignation,
  FrontPublicLocation,
} from "../frontMenu/frontMenuLookup.model.js";
import { getNextSequence } from "../../utils/counter.util.js";
import PortalMaintenance from "./portalMaintenance.model.js";
import Role from "../role/role.model.js";
import MasterDesignation from "../adminMapping/designation.model.js";

const STATUS_ROLES = new Set([1, 2]);
const COUNTER_NAMES = {
  locations: "commLocationId",
  "contact-categories": "contactCategoryId",
  "contact-designations": "contactDesignationId",
  "portal-maintenance": "portalMaintenanceId",
  "master-designations": "designationId",
};

const MASTER_CONFIG = {
  locations: {
    model: FrontPublicLocation,
    idField: "id",
    nameHiField: "location_name_hi",
    nameEnField: "location_name_en",
    statusField: "status",
    maxNameLength: 100, // Original controller limit; legacy SQL column is varchar(45).
    uniqueNames: true,
    createdByField: "added_by",
    createdDateField: "added_date",
    updatedByField: "edited_by",
    updatedDateField: "edited_date",
  },
  "contact-categories": {
    model: FrontPublicContactCategory,
    idField: "cat_id",
    nameHiField: "category_hi",
    nameEnField: "category_en",
    statusField: "cat_status",
    maxNameLength: 100,
    uniqueNames: true,
    createdByField: "added_by",
    createdDateField: "added_date",
    updatedByField: "edit_by",
    updatedDateField: "edit_date",
  },
  "contact-designations": {
    model: FrontPublicContactDesignation,
    idField: "d_id",
    nameHiField: "designation_hi",
    nameEnField: "designation_en",
    statusField: "status",
    maxNameLength: 100,
    statusAsString: true,
    createdByField: "added_by",
    createdDateField: "added_date",
    updatedByField: "edit_by",
    updatedDateField: "edit_date",
  },
  "master-designations": {
    model: MasterDesignation,
    idField: "designation_id",
    nameHiField: "designation_name",
    nameEnField: null,
    statusField: "designation_status",
    maxNameLength: 50,
    uniqueNames: true,
    createdByField: "added_by",
    createdDateField: "added_date",
    updatedByField: "edit_by",
    updatedDateField: "edit_date",
  },
};

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function isStatusRole(roleId) {
  return STATUS_ROLES.has(Number(roleId));
}

function isSuperAdmin(roleId) {
  return Number(roleId) === 1;
}

function getMasterConfig(type) {
  const config = MASTER_CONFIG[type];
  if (!config) throw createError("Unknown contact master.", 404);
  return config;
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw createError("A valid record ID is required.");
  }
  return id;
}

function parseStatus(value) {
  if (value !== 0 && value !== 1 && value !== "0" && value !== "1") {
    throw createError("Please select a valid status.");
  }
  return Number(value);
}

function normalizeText(value, label, maxLength) {
  const text = String(value ?? "").trim();
  if (text.length < 2 || text.length > maxLength) {
    throw createError(`${label} must contain 2 to ${maxLength} characters.`);
  }
  return text;
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function dateTimeNow() {
  return new Date().toISOString().slice(0, 19).replace("T", " ");
}

function dateNow() {
  return new Date().toISOString().slice(0, 10);
}

async function initializeCounter(type, Model, idField) {
  const highestRecord = await Model.findOne()
    .sort({ [idField]: -1 })
    .select({ [idField]: 1 })
    .lean();

  await Counter.findOneAndUpdate(
    { _id: COUNTER_NAMES[type] },
    { $max: { sequence_value: Number(highestRecord?.[idField] || 0) } },
    { upsert: true, returnDocument: "after" }
  );
}

async function nextId(type, Model, idField) {
  await initializeCounter(type, Model, idField);
  return getNextSequence(COUNTER_NAMES[type]);
}

async function ensureUniqueNames(config, input, exceptId) {
  if (!config.uniqueNames) return;
  if (!config.nameEnField) {
    const key = String(input[config.nameHiField] || "")
      .replace(/[\s\t\n]+/g, "")
      .toLowerCase();
    const filter = { [config.nameHiField]: { $exists: true } };
    if (exceptId !== undefined) filter[config.idField] = { $ne: exceptId };
    const existing = await config.model.find(filter)
      .select({ [config.nameHiField]: 1 })
      .lean();
    if (existing.some((record) =>
      String(record[config.nameHiField] || "")
        .replace(/[\s\t\n]+/g, "")
        .toLowerCase() === key
    )) {
      throw createError("This designation already exists. Please try another name.", 409);
    }
    return;
  }

  for (const [field, label] of [
    [config.nameHiField, config.nameEnField ? "Hindi name" : "Designation name"],
    ...(config.nameEnField ? [[config.nameEnField, "English name"]] : []),
  ]) {
    const filter = {
      [field]: {
        $regex: `^${escapeRegExp(input[field])}$`,
        $options: "i",
      },
    };
    if (exceptId !== undefined) {
      filter[config.idField] = { $ne: exceptId };
    }

    if (await config.model.findOne(filter).select({ [config.idField]: 1 }).lean()) {
      throw createError(`The ${label} is already in use.`, 409);
    }
  }
}

async function getActiveCategory(categoryId) {
  const category = await FrontPublicContactCategory.findOne({
    cat_id: categoryId,
    cat_status: 1,
    is_delete: 0,
  }).lean();
  if (!category) {
    throw createError("Select an active, non-deleted contact category.");
  }
}

async function getActiveRole(roleId) {
  const role = await Role.findOne({
    id: roleId,
    isdelete: 0,
  }).lean();
  if (!role) throw createError("Select an active role.");
}

function formatMasterInput(type, input) {
  const config = getMasterConfig(type);
  if (type === "master-designations") {
    const roleId = parseId(input.roleId);
    return {
      designation_name: normalizeText(
        input.designation_name,
        "Designation name",
        config.maxNameLength
      ),
      upm_id: roleId,
    };
  }
  const result = {
    [config.nameHiField]: normalizeText(
      input[config.nameHiField],
      "Hindi name",
      config.maxNameLength
    ),
    [config.nameEnField]: normalizeText(
      input[config.nameEnField],
      "English name",
      config.maxNameLength
    ),
  };

  if (type === "contact-designations") {
    result.cat_id = parseId(input.cat_id);
  }

  return result;
}

function statusForWrite(config, input, roleId, currentValue = undefined) {
  if (!isStatusRole(roleId)) {
    if (currentValue !== undefined) return currentValue;
    return config.statusAsString ? "0" : 0;
  }

  const status = parseStatus(
    input.status !== undefined ? input.status : input.designation_status
  );
  return config.statusAsString ? String(status) : status;
}

async function checkMasterReferences(type, id) {
  if (type === "locations") {
    if (await FrontPublicContact.countDocuments({ location: id })) {
      throw createError(
        "This location is used by contact records and cannot be deleted.",
        409
      );
    }
  } else if (type === "contact-categories") {
    const [designationCount, contactCount] = await Promise.all([
      FrontPublicContactDesignation.countDocuments({ cat_id: id }),
      FrontPublicContact.countDocuments({ cat_id: id }),
    ]);
    if (designationCount || contactCount) {
      throw createError(
        "This category is used by contact records or designations and cannot be deleted.",
        409
      );
    }
  } else if (type === "contact-designations") {
    if (await FrontPublicContact.countDocuments({ d_id: id })) {
      throw createError(
        "This designation is used by contact records and cannot be deleted.",
        409
      );
    }
  }
}

async function adminNamesFor(rows, fields) {
  const ids = [
    ...new Set(
      rows
        .flatMap((row) => fields.map((field) => Number(row[field] || 0)))
        .filter((id) => Number.isSafeInteger(id) && id > 0)
    ),
  ];
  if (!ids.length) return new Map();

  const admins = await Admin.find({ admin_id: { $in: ids } })
    .select("admin_id admin_fname admin_lname admin_username")
    .lean();
  return new Map(
    admins.map((admin) => [
      Number(admin.admin_id),
      [admin.admin_fname, admin.admin_lname].filter(Boolean).join(" ").trim() ||
        admin.admin_username ||
        `#${admin.admin_id}`,
    ])
  );
}

async function enrichMasterRows(type, records) {
  const config = getMasterConfig(type);
  const adminFields = [config.createdByField, config.updatedByField];
  const adminNames = await adminNamesFor(records, adminFields);
  let categoriesById = new Map();
  let rolesById = new Map();

  if (type === "contact-designations") {
    const categories = await FrontPublicContactCategory.find({})
      .select("cat_id category_hi category_en")
      .lean();
    categoriesById = new Map(
      categories.map((category) => [Number(category.cat_id), category])
    );
  }
  if (type === "master-designations") {
    const roles = await Role.find({ isdelete: 0 })
      .select("id upm_name")
      .lean();
    rolesById = new Map(
      roles.map((role) => [Number(role.id), role.upm_name])
    );
  }

  return records.map((record) => {
    const createdBy = Number(record[config.createdByField] || 0);
    const updatedBy = Number(record[config.updatedByField] || 0);
    const lastModifiedBy = updatedBy || createdBy;
    const row = {
      ...record,
      last_modified_by: adminNames.get(lastModifiedBy) || "—",
      last_modified_date:
        record[config.updatedDateField] || record[config.createdDateField] || null,
    };

    if (type === "contact-designations") {
      const category = categoriesById.get(Number(record.cat_id));
      row.category_hi = category?.category_hi || "";
      row.category_en = category?.category_en || "";
    }
    if (type === "master-designations") {
      row.role_name = rolesById.get(Number(record.upm_id)) || "";
    }
    return row;
  });
}

export async function listMasterRecords(type, {
  adminId,
  roleId,
  includeDeleted = false,
} = {}) {
  const config = getMasterConfig(type);
  const filter = type === "master-designations"
    ? {}
    : { is_delete: includeDeleted ? 1 : 0 };

  if (type !== "master-designations" && !includeDeleted && !isStatusRole(roleId)) {
    filter[config.createdByField] = Number(adminId);
  }

  const sort = type === "contact-designations"
    ? { cat_id: 1, d_id: 1 }
    : type === "master-designations"
      ? { added_date: -1, designation_id: -1 }
      : { [config.idField]: 1 };
  const records = await config.model.find(filter).sort(sort).lean();
  const data = await enrichMasterRows(type, records);
  const response = {
    records: data,
    permissions: { canSetStatus: isStatusRole(roleId) },
  };

  if (type === "contact-designations") {
    response.categories = await FrontPublicContactCategory.find({
      cat_status: 1,
      is_delete: 0,
    })
      .select("cat_id category_hi category_en")
      .sort({ cat_id: 1 })
      .lean();
  }
  if (type === "master-designations") {
    response.roles = await Role.find({ isdelete: 0 })
      .select("id upm_name")
      .sort({ id: 1 })
      .lean();
  }

  return response;
}

export async function createMasterRecord(type, input, { adminId, roleId } = {}) {
  const config = getMasterConfig(type);
  const fields = formatMasterInput(type, input);
  await ensureUniqueNames(config, fields);

  if (type === "contact-designations") {
    await getActiveCategory(fields.cat_id);
  }
  if (type === "master-designations") {
    await getActiveRole(fields.upm_id);
  }

  const record = {
    ...fields,
    [config.idField]: await nextId(type, config.model, config.idField),
    [config.createdByField]: Number(adminId),
    [config.createdDateField]: type === "locations" ? dateNow() : dateTimeNow(),
    [config.statusField]: statusForWrite(config, input, roleId),
    ...(type === "master-designations" ? {} : { is_delete: 0 }),
  };

  const created = await config.model.create(record);
  return created.toObject ? created.toObject() : created;
}

export async function updateMasterRecord(
  type,
  value,
  input,
  { roleId, adminId } = {}
) {
  const config = getMasterConfig(type);
  const id = parseId(value);
  const filter = type === "master-designations"
    ? { [config.idField]: id }
    : { [config.idField]: id, is_delete: 0 };
  const current = await config.model.findOne(filter).lean();
  if (!current) throw createError("Record not found.", 404);

  const fields = formatMasterInput(type, input);
  await ensureUniqueNames(config, fields, id);

  if (type === "contact-designations") {
    await getActiveCategory(fields.cat_id);
  }
  if (type === "master-designations") {
    await getActiveRole(fields.upm_id);
  }

  const updates = {
    ...fields,
    [config.statusField]: statusForWrite(
      config,
      input,
      roleId,
      current[config.statusField]
    ),
    [config.updatedByField]: Number(adminId),
    [config.updatedDateField]: type === "locations" ? dateNow() : dateTimeNow(),
  };

  const updated = await config.model
    .findOneAndUpdate(filter, { $set: updates }, { new: true, runValidators: true })
    .lean();
  if (!updated) throw createError("Record not found.", 404);
  return updated;
}

export async function deleteMasterRecord(type, value, { adminId } = {}) {
  if (type === "master-designations") {
    throw createError("The original Master Designation module does not support delete.", 405);
  }
  const config = getMasterConfig(type);
  const id = parseId(value);
  const filter = { [config.idField]: id, is_delete: 0 };
  const record = await config.model.findOne(filter).lean();
  if (!record) throw createError("Record not found.", 404);

  await checkMasterReferences(type, id);

  const result = await config.model.updateOne(filter, {
    $set: {
      is_delete: 1,
      [config.updatedByField]: Number(adminId),
      [config.updatedDateField]: type === "locations" ? dateNow() : dateTimeNow(),
    },
  });
  if (!result.modifiedCount) throw createError("Record could not be deleted.", 409);
  return { id, is_delete: 1 };
}

export async function restoreMasterRecord(type, value, { adminId } = {}) {
  if (type === "master-designations") {
    throw createError("The original Master Designation module does not support restore.", 405);
  }
  const config = getMasterConfig(type);
  const id = parseId(value);
  const filter = { [config.idField]: id, is_delete: 1 };
  const record = await config.model.findOne(filter).lean();
  if (!record) throw createError("Deleted record not found.", 404);

  const updates = {
    is_delete: 0,
    [config.updatedByField]: Number(adminId),
    [config.updatedDateField]: type === "locations" ? dateNow() : dateTimeNow(),
  };
  if (type === "locations") updates.status = 1;

  const restored = await config.model
    .findOneAndUpdate(filter, { $set: updates }, { new: true, runValidators: true })
    .lean();
  if (!restored) throw createError("Record could not be restored.", 409);
  return restored;
}

export async function permanentlyDeleteMasterRecord(type, value) {
  if (type === "master-designations") {
    throw createError("The original Master Designation module does not support permanent deletion.", 405);
  }
  const config = getMasterConfig(type);
  const id = parseId(value);
  const filter = { [config.idField]: id, is_delete: 1 };
  if (!(await config.model.findOne(filter).select({ [config.idField]: 1 }).lean())) {
    throw createError("Deleted record not found.", 404);
  }

  await checkMasterReferences(type, id);
  const result = await config.model.deleteOne(filter);
  if (!result.deletedCount) {
    throw createError("Record could not be permanently deleted.", 409);
  }
  return { id, deleted: true };
}

async function latestMaintenanceRecord() {
  return PortalMaintenance.findOne({})
    .sort({ id: -1 })
    .lean();
}

export async function getPortalMaintenance({
  status = "",
  page = 1,
  roleId,
} = {}) {
  const currentPage = Math.max(1, Math.floor(Number(page) || 1));
  const perPage = 10;
  const filter = {};

  if (status !== "") {
    const parsedStatus = parseStatus(status);
    filter.maintenance_status = { $in: [parsedStatus, String(parsedStatus)] };
  }

  const latest = await latestMaintenanceRecord();
  const [records, totalRecords] = await Promise.all([
    PortalMaintenance.find(filter)
      .sort({ created_date: -1, id: -1 })
      .skip((currentPage - 1) * perPage)
      .limit(perPage)
      .lean(),
    PortalMaintenance.countDocuments(filter),
  ]);
  const names = await adminNamesFor(records, ["created_by"]);

  return {
    latest,
    isUnderMaintenance: Number(latest?.maintenance_status) === 1,
    allowedStatuses: latest
      ? [1 - Number(latest.maintenance_status)]
      : [1],
    canToggle: isSuperAdmin(roleId),
    records: records.map((record) => ({
      ...record,
      created_by_name: names.get(Number(record.created_by)) || "—",
    })),
    pagination: {
      currentPage,
      perPage,
      totalRecords,
      totalPages: Math.ceil(totalRecords / perPage),
    },
  };
}

export async function createPortalMaintenanceEntry(
  input,
  { adminId, roleId } = {}
) {
  if (!isSuperAdmin(roleId)) {
    throw createError("Only the Super Admin can change portal maintenance status.", 403);
  }

  const status = parseStatus(input.maintenance_status);
  const remarks = sanitizeHtml(String(input.remarks || "").trim(), {
    allowedTags: [],
    allowedAttributes: {},
  }).trim();
  if (remarks.length < 5 || remarks.length > 255) {
    throw createError("Remarks must contain 5 to 255 characters.");
  }

  const latest = await latestMaintenanceRecord();
  const allowedStatuses = latest ? [1 - Number(latest.maintenance_status)] : [1];
  if (!allowedStatuses.includes(status)) {
    throw createError("The portal status must change from its current value.", 409);
  }

  return PortalMaintenance.create({
    id: await nextId(
      "portal-maintenance",
      PortalMaintenance,
      "id"
    ),
    maintenance_status: status,
    remarks,
    created_date: dateTimeNow(),
    created_by: Number(adminId),
    updated_date: null,
    updated_by: 0,
  });
}
