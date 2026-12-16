
import mongoose from "mongoose";

import MenuModule from "./menuModule.model.js";
import MenuModuleLog from "./menuModuleLog.model.js";
import FrontMenu from "./frontMenu.model.js";

import Admin from "../admin/admin.model.js";
import Role from "../role/role.model.js";
import Counter from "../menu/counter.model.js";

import { getNextSequence } from "../../utils/counter.util.js";

const MODULE_COUNTER = "menuModuleId";
const MODULE_LOG_COUNTER = "menuModuleLogId";

/**
 * Synchronize a counter with the highest existing numeric ID.
 * This is important when migrating records from the original SQL database.
 */
const initializeCounter = async (counterName, Model, field) => {
  const highest = await Model.findOne()
    .sort({ [field]: -1 })
    .select(field)
    .lean();

  await Counter.updateOne(
    { _id: counterName },
    {
      $max: {
        sequence_value: Number(highest?.[field] || 0),
      },
    },
    { upsert: true }
  );
};

/**
 * Generate the next Menu Module ID.
 */
const nextModuleId = async () => {
  await initializeCounter(
    MODULE_COUNTER,
    MenuModule,
    "module_id"
  );

  return getNextSequence(MODULE_COUNTER);
};

/**
 * Generate the next audit-log ID.
 * Counter initialization is performed before starting the transaction.
 */
const nextLogId = async (session) => {
  return getNextSequence(MODULE_LOG_COUNTER, session);
};

/**
 * Normalize incoming form values.
 */
const cleanModuleData = (data) => ({
  module_name: String(data.module_name || "").trim(),
  module_url: String(data.module_url || "").trim(),
});

/**
 * Validate Menu Module fields.
 *
 * Original behaviour:
 * Add:
 * - Module name required, minimum 2 characters.
 * - Module URL required and must be a valid URL.
 *
 * Edit:
 * - Module name required, minimum 2 characters.
 * - Module URL required.
 *
 * Database fields are limited to 100 characters.
 */
const validateModuleData = (data, isCreate = false) => {
  const errors = [];
  const { module_name, module_url } = cleanModuleData(data);

  if (!module_name) {
    errors.push("Module Name is required.");
  } else if (module_name.length < 2) {
    errors.push("Module Name must contain at least 2 characters.");
  } else if (module_name.length > 100) {
    errors.push("Module Name cannot exceed 100 characters.");
  }

  if (!module_url) {
    errors.push("Module URL is required.");
  } else if (module_url.length > 100) {
    errors.push("Module URL cannot exceed 100 characters.");
  } else if (isCreate) {
    try {
      const parsed = new URL(module_url);

      if (!["http:", "https:"].includes(parsed.protocol)) {
        errors.push("Please enter a valid URL.");
      }
    } catch {
      errors.push("Please enter a valid URL.");
    }
  }

  return errors;
};

/**
 * Resolve administrator names and their role names.
 * Used by the Menu Modules listing.
 */
const getAdministratorLabels = async (rows) => {
  const adminIds = [
    ...new Set(
      rows
        .flatMap((row) => [
          Number(row.added_by),
          Number(row.edit_by),
        ])
        .filter(Boolean)
    ),
  ];

  if (!adminIds.length) {
    return rows.map((row) => ({
      ...row,
      admin_name: "",
      edited_name: "",
    }));
  }

  const admins = await Admin.find({
    admin_id: { $in: adminIds },
  })
    .select("admin_id admin_username admin_upm_id")
    .lean();

  const roleIds = [
    ...new Set(
      admins
        .map((admin) => Number(admin.admin_upm_id))
        .filter(Boolean)
    ),
  ];

  const roles = await Role.find({
    id: { $in: roleIds },
  })
    .select("id upm_name")
    .lean();

  const roleMap = new Map(
    roles.map((role) => [
      Number(role.id),
      role.upm_name,
    ])
  );

  const adminMap = new Map(
    admins.map((admin) => [
      Number(admin.admin_id),
      `${admin.admin_username || ""} (${
        roleMap.get(Number(admin.admin_upm_id)) || "Unknown Role"
      })`,
    ])
  );

  return rows.map((row) => ({
    ...row,
    admin_name:
      adminMap.get(Number(row.added_by)) || "",
    edited_name:
      adminMap.get(Number(row.edit_by)) || "",
  }));
};

/**
 * GET: Fetch all Menu Modules.
 */
export const getAllMenuModules = async () => {
  const rows = await MenuModule.find()
    .sort({ module_id: 1 })
    .lean();

  return getAdministratorLabels(rows);
};

/**
 * GET: Fetch one Menu Module by its original numeric ID.
 */
export const getMenuModuleById = async (moduleId) => {
  return MenuModule.findOne({
    module_id: Number(moduleId),
  }).lean();
};

/**
 * CREATE: Add a Menu Module.
 */
export const createMenuModule = async (
  input,
  userId,
  remoteAddress
) => {
  const errors = validateModuleData(input, true);

  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.statusCode = 400;
    throw error;
  }

  const data = cleanModuleData(input);

  const moduleId = await nextModuleId();

  const record = new MenuModule({
    module_id: moduleId,
    module_name: data.module_name,
    module_url: data.module_url,
    added_date: new Date(),
    added_by: Number(userId),
    edit_date: null,
    edit_by: 0,
    remote_address: remoteAddress || null,
  });

  return record.save();
};

/**
 * UPDATE: Update a Menu Module.
 *
 * Before updating, the complete old record is inserted into
 * tbl_menu_modules_log with operation_type = 1.
 *
 * Both operations are performed in one MongoDB transaction.
 */
export const updateMenuModule = async (
  moduleId,
  input,
  userId,
  remoteAddress
) => {
  const errors = validateModuleData(input, false);

  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.statusCode = 400;
    throw error;
  }

  const id = Number(moduleId);
  const data = cleanModuleData(input);

  if (!Number.isInteger(id) || id <= 0) {
    const error = new Error("Invalid Menu Module ID.");
    error.statusCode = 400;
    throw error;
  }

  // Initialize the log counter before opening the transaction.
  await initializeCounter(
    MODULE_LOG_COUNTER,
    MenuModuleLog,
    "log_id"
  );

  const session = await mongoose.startSession();

  try {
    let updatedRecord = null;

    await session.withTransaction(async () => {
      const existing = await MenuModule.findOne({
        module_id: id,
      })
        .session(session)
        .lean();

      if (!existing) {
        const error = new Error("Record not found.");
        error.statusCode = 404;
        throw error;
      }

      const now = new Date();
      const logId = await nextLogId(session);

      const logEntry = {
        log_id: logId,
        module_id: existing.module_id,
        module_name: existing.module_name,
        module_url: existing.module_url,
        added_date: existing.added_date,
        added_by: existing.added_by,
        edit_date: existing.edit_date,
        edit_by: existing.edit_by,
        remote_address: existing.remote_address || null,
        operation_type: 1,
        log_created_by: Number(userId),
        log_created_date: now,
      };

      await MenuModuleLog.create(
        [logEntry],
        { session }
      );

      updatedRecord = await MenuModule.findOneAndUpdate(
        { module_id: id },
        {
          $set: {
            module_name: data.module_name,
            module_url: data.module_url,
            edit_date: now,
            edit_by: Number(userId),
            remote_address: remoteAddress || null,
          },
        },
        {
          new: true,
          runValidators: true,
          session,
        }
      ).lean();
    });

    return updatedRecord;
  } finally {
    await session.endSession();
  }
};

/**
 * DELETE: Delete a Menu Module.
 *
 * Original CodeIgniter behaviour:
 * - Check whether this module is used in tbl_menu.
 * - If used, block deletion with the original warning.
 * - If unused, insert the old record into the audit log.
 * - Delete the original record.
 *
 * Audit log operation_type = 2.
 */
export const deleteMenuModule = async (
  moduleId,
  userId
) => {
  const id = Number(moduleId);

  if (!Number.isInteger(id) || id <= 0) {
    const error = new Error("Invalid Menu Module ID.");
    error.statusCode = 400;
    throw error;
  }

  // Initialize the log counter before opening the transaction.
  await initializeCounter(
    MODULE_LOG_COUNTER,
    MenuModuleLog,
    "log_id"
  );

  const session = await mongoose.startSession();

  try {
    let result = null;

    await session.withTransaction(async () => {
      const existing = await MenuModule.findOne({
        module_id: id,
      })
        .session(session)
        .lean();

      if (!existing) {
        const error = new Error("Record not found.");
        error.statusCode = 404;
        throw error;
      }

      // IMPORTANT:
      // This is the public Front Menu collection tbl_menu,
      // not the admin menu collection tbl_menus.
      const usedByFrontMenu = await FrontMenu.exists({
        module_id: id,
      }).session(session);

      if (usedByFrontMenu) {
        const error = new Error(
          "To delete this record, first you have to delete this module from Top Menu/Side Menu/Bottom Menu."
        );

        error.statusCode = 409;
        throw error;
      }

      const now = new Date();
      const logId = await nextLogId(session);

      const logEntry = {
        log_id: logId,
        module_id: existing.module_id,
        module_name: existing.module_name,
        module_url: existing.module_url,
        added_date: existing.added_date,
        added_by: existing.added_by,
        edit_date: existing.edit_date,
        edit_by: existing.edit_by,
        remote_address: existing.remote_address || null,
        operation_type: 2,
        log_created_by: Number(userId),
        log_created_date: now,
      };

      await MenuModuleLog.create(
        [logEntry],
        { session }
      );

      await MenuModule.deleteOne(
        { module_id: id },
        { session }
      );

      result = {
        module_id: id,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};
