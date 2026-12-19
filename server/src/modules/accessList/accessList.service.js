
import mongoose from "mongoose";
import AccessList from "./accessList.model.js";
import AccessListLog from "./accessListLog.model.js";
import Menu from "../menu/menu.model.js";
import {
  getNextSequence,
  initializeSequenceCounter,
} from "../../utils/counter.util.js";
import Admin from "../admin/admin.model.js";

// --------------------
// Counter names
// --------------------
const ACCESS_LIST_COUNTER = "access_list_id";
const ACCESS_LIST_LOG_COUNTER = "access_list_log_id";

// --------------------
// Validation helpers
// --------------------
function validatePayload(payload) {
  const title = String(payload.controller_title ?? "").trim();
  const functionNames = String(
    payload.auth_function_name ?? ""
  ).trim();

  const menuId = Number(payload.menu_id);
  const status = Number(payload.status);

  if (!title) {
    throw new Error("Title is required.");
  }

  if (title.length > 100) {
    throw new Error("Title must not exceed 100 characters.");
  }

  if (!/^[A-Za-z0-9 ]+$/.test(title)) {
    throw new Error(
      "Title can contain letters, numbers and spaces only."
    );
  }

  if (!Number.isInteger(menuId) || menuId < 1) {
    throw new Error("Please select a valid Module.");
  }

  if (!functionNames || functionNames.length < 2) {
    throw new Error("Function names must be at least 2 characters.");
  }

  if (functionNames.length > 512) {
    throw new Error("Function names must not exceed 512 characters.");
  }

  if (!/^[A-Za-z,_-]+$/.test(functionNames)) {
    throw new Error(
      "Function names may contain letters, commas, underscores and hyphens only."
    );
  }

  if (![0, 1].includes(status)) {
    throw new Error("Invalid status.");
  }

  const names = functionNames.split(",");

  if (names.some((name) => name.trim().length === 0)) {
    throw new Error("Function names cannot contain empty entries.");
  }

  return {
    controller_title: title,
    auth_function_name: functionNames,
    menu_id: menuId,
    status,
  };
}

// --------------------
// Menu helpers
// --------------------
export async function getActiveMenus() {
  return Menu.find({ is_active: 1 })
    .sort({ controller_name: 1 })
    .select("id menu_name controller_name is_active")
    .lean();
}

async function verifyMenuExists(menuId) {
  const menu = await Menu.findOne({
    id: menuId,
    is_active: 1,
  }).lean();

  if (!menu) {
    throw new Error(
      "Selected Module does not exist or is inactive."
    );
  }

  return menu;
}

// --------------------
// Admin identity helper
// --------------------
async function enrichAuditUsers(records) {
  if (!records.length) {
    return records;
  }

  const adminIds = [
    ...new Set(
      records
        .flatMap((record) => [
          Number(record.added_by),
          Number(record.edit_by),
        ])
        .filter((id) => Number.isInteger(id) && id > 0)
    ),
  ];

  if (!adminIds.length) {
    return records.map((record) => ({
      ...record,
      added_by_name: "-",
      edit_by_name: "-",
    }));
  }

  const admins = await Admin.find({
    admin_id: { $in: adminIds },
  })
    .select("admin_id admin_username admin_fname admin_lname")
    .lean();

  const adminMap = new Map(
    admins.map((admin) => [
      admin.admin_id,
      `${admin.admin_fname} ${admin.admin_lname}`.trim(),
    ])
  );

  return records.map((record) => ({
    ...record,
    added_by_name:
      adminMap.get(Number(record.added_by)) || "-",
    edit_by_name:
      adminMap.get(Number(record.edit_by)) || "-",
  }));
}

// --------------------
// List
// --------------------
// --------------------
// List
// --------------------
export async function getAllAccessLists() {
  const records = await AccessList.find()
    .sort({ id: -1 })
    .lean();

  const enrichedRecords = await enrichAuditUsers(records);

  const menuIds = records.map((record) => record.menu_id);

  const menus = await Menu.find({
    id: { $in: menuIds },
  })
    .select("id menu_name controller_name")
    .lean();

  const menuMap = new Map(
    menus.map((menu) => [menu.id, menu])
  );

  return enrichedRecords.map((record) => ({
    ...record,
    menu: menuMap.get(record.menu_id) ?? null,
  }));
}

// --------------------
// Single record
// --------------------
// --------------------
// Single record
// --------------------
export async function getAccessListById(id) {
  const recordId = Number(id);

  if (!Number.isInteger(recordId) || recordId < 1) {
    throw new Error("Invalid Access List ID.");
  }

  const record = await AccessList.findOne({
    id: recordId,
  }).lean();

  if (!record) {
    throw new Error("Access List record not found.");
  }

  const [enrichedRecord] = await enrichAuditUsers([record]);

  const menu = await Menu.findOne({
    id: record.menu_id,
  })
    .select("id menu_name controller_name")
    .lean();

  return {
    ...enrichedRecord,
    menu: menu ?? null,
  };
}
// --------------------
// Create
// --------------------
export async function createAccessList(
  payload,
  currentUserId = 0,
  ip = null
) {
  const validated = validatePayload(payload);

  await verifyMenuExists(validated.menu_id);

  const duplicate = await AccessList.findOne({
    menu_id: validated.menu_id,
  }).lean();

  if (duplicate) {
    throw new Error(
      "An Access List record already exists for this Module."
    );
  }

  await initializeSequenceCounter(
    ACCESS_LIST_COUNTER,
    AccessList,
    "id"
  );

  const session = await mongoose.startSession();

  try {
    let createdRecord;

    await session.withTransaction(async () => {
      const id = await getNextSequence(
        ACCESS_LIST_COUNTER,
        session
      );

      const record = new AccessList({
        id,
        ...validated,
        added_date: new Date(),
        added_by: Number(currentUserId) || 0,
        edit_date: null,
        edit_by: 0,
        remote_address: ip,
      });

      await record.save({ session });

      createdRecord = record.toObject();
    });

    return createdRecord;
  } finally {
    await session.endSession();
  }
}

// --------------------
// Update + audit log
// --------------------
export async function updateAccessList(
  id,
  payload,
  currentUserId = 0,
  ip = null
) {
  const recordId = Number(id);

  if (!Number.isInteger(recordId) || recordId < 1) {
    throw new Error("Invalid Access List ID.");
  }

  const validated = validatePayload(payload);

  await verifyMenuExists(validated.menu_id);

  await initializeSequenceCounter(
    ACCESS_LIST_LOG_COUNTER,
    AccessListLog,
    "log_id"
  );

  const session = await mongoose.startSession();

  try {
    let updatedRecord;

    await session.withTransaction(async () => {
      const existing = await AccessList.findOne({
        id: recordId,
      }).session(session);

      if (!existing) {
        throw new Error("Access List record not found.");
      }

      const duplicate = await AccessList.findOne({
        menu_id: validated.menu_id,
        id: { $ne: recordId },
      }).session(session);

      if (duplicate) {
        throw new Error(
          "An Access List record already exists for this Module."
        );
      }

      // Capture the original record before modifying it.
      const oldRecord = existing.toObject();

      // Update current record.
      existing.controller_title = validated.controller_title;
      existing.auth_function_name =
        validated.auth_function_name;
      existing.menu_id = validated.menu_id;
      existing.status = validated.status;
      existing.edit_date = new Date();
      existing.edit_by = Number(currentUserId) || 0;
      existing.remote_address = ip;

      await existing.save({ session });

      const logId = await getNextSequence(
        ACCESS_LIST_LOG_COUNTER,
        session
      );

      // Log the previous state.
      await AccessListLog.create(
        [
          {
            log_id: logId,
            id: oldRecord.id,
            menu_id: oldRecord.menu_id,
            auth_function_name:
              oldRecord.auth_function_name,
            controller_title: oldRecord.controller_title,
            added_date: oldRecord.added_date,
            added_by: oldRecord.added_by,
            edit_date: oldRecord.edit_date,
            edit_by: oldRecord.edit_by,
            status: oldRecord.status,
            remote_address: oldRecord.remote_address,
            operation_type: 1,
            log_created_by:
              Number(currentUserId) || 0,
            log_created_date: new Date(),
          },
        ],
        { session }
      );

      updatedRecord = existing.toObject();
    });

    return updatedRecord;
  } finally {
    await session.endSession();
  }
}

// --------------------
// Delete dependency check
// --------------------
export async function checkDeleteDependency(menuId) {
  const dependency = await mongoose.connection
    .collection("tbl_auth_acl")
    .findOne({
      menu_id: Number(menuId),
    });

  return Boolean(dependency);
}

// --------------------
// Delete + audit log
// --------------------
export async function deleteAccessList(
  id,
  currentUserId = 0
) {
  const recordId = Number(id);

  if (!Number.isInteger(recordId) || recordId < 1) {
    throw new Error("Invalid Access List ID.");
  }

  await initializeSequenceCounter(
    ACCESS_LIST_LOG_COUNTER,
    AccessListLog,
    "log_id"
  );

  const session = await mongoose.startSession();

  try {
    let deletedRecord;

    await session.withTransaction(async () => {
      const existing = await AccessList.findOne({
        id: recordId,
      }).session(session);

      if (!existing) {
        throw new Error("Access List record not found.");
      }

      // Check Assign User Access dependency.
      const dependency = await mongoose.connection
        .collection("tbl_auth_acl")
        .findOne(
          { menu_id: existing.menu_id },
          { session }
        );

      if (dependency) {
        throw new Error(
          "To delete this record, first you have to delete Access Privilege from Assign User Access menu."
        );
      }

      // Capture the original state.
      const oldRecord = existing.toObject();

      const logId = await getNextSequence(
        ACCESS_LIST_LOG_COUNTER,
        session
      );

      // Record deletion in audit log.
      await AccessListLog.create(
        [
          {
            log_id: logId,
            id: oldRecord.id,
            menu_id: oldRecord.menu_id,
            auth_function_name:
              oldRecord.auth_function_name,
            controller_title: oldRecord.controller_title,
            added_date: oldRecord.added_date,
            added_by: oldRecord.added_by,
            edit_date: oldRecord.edit_date,
            edit_by: oldRecord.edit_by,
            status: oldRecord.status,
            remote_address: oldRecord.remote_address,
            operation_type: 2,
            log_created_by:
              Number(currentUserId) || 0,
            log_created_date: new Date(),
          },
        ],
        { session }
      );

      // Delete original record.
      await AccessList.deleteOne({
        id: recordId,
      }).session(session);

      deletedRecord = oldRecord;
    });

    return deletedRecord;
  } finally {
    await session.endSession();
  }
}
