import {
  createMasterRecord,
  createPortalMaintenanceEntry,
  deleteMasterRecord,
  getPortalMaintenance,
  listMasterRecords,
  permanentlyDeleteMasterRecord,
  restoreMasterRecord,
  updateMasterRecord,
} from "./masterManagement.service.js";
import { ROLE_IDS } from "../role/rolePolicy.js";

function context(req) {
  const activeRoleId = Number(req.activePrivilege?.role_id || 0);
  const primaryRoleId = Number(
    req.activePrivilege?.primary_role_id || 0
  );

  return {
    adminId: Number(req.user?.admin_id || 0),
    roleId:
      primaryRoleId === ROLE_IDS.SUPER_ADMIN
        ? ROLE_IDS.SUPER_ADMIN
        : activeRoleId,
  };
}

function sendError(res, error) {
  return res.status(error.statusCode || 400).json({
    success: false,
    message: error.message || "Unable to complete the request.",
  });
}

export async function listMasterRecordsController(req, res) {
  try {
    const result = await listMasterRecords(req.params.type, {
      ...context(req),
      includeDeleted: req.query.includeDeleted === "true",
    });
    const { records, ...metadata } = result;
    return res.json({ success: true, data: records, ...metadata });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function createMasterRecordController(req, res) {
  try {
    const record = await createMasterRecord(req.params.type, req.body, context(req));
    return res.status(201).json({
      success: true,
      message: "Data successfully submitted.",
      data: record,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function updateMasterRecordController(req, res) {
  try {
    const record = await updateMasterRecord(
      req.params.type,
      req.params.id,
      req.body,
      context(req)
    );
    return res.json({
      success: true,
      message: "Data successfully updated.",
      data: record,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function deleteMasterRecordController(req, res) {
  try {
    const result = await deleteMasterRecord(req.params.type, req.params.id, context(req));
    return res.json({
      success: true,
      message: "Data successfully deleted.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function restoreMasterRecordController(req, res) {
  try {
    const result = await restoreMasterRecord(req.params.type, req.params.id, context(req));
    return res.json({
      success: true,
      message: "Data successfully restored.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function permanentlyDeleteMasterRecordController(req, res) {
  try {
    const result = await permanentlyDeleteMasterRecord(req.params.type, req.params.id);
    return res.json({
      success: true,
      message: "Data permanently deleted.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getPortalMaintenanceController(req, res) {
  try {
    const result = await getPortalMaintenance({
      status: req.query.status ?? "",
      page: req.query.page,
      roleId: context(req).roleId,
    });
    return res.json({ success: true, data: result });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function createPortalMaintenanceController(req, res) {
  try {
    const result = await createPortalMaintenanceEntry(req.body, context(req));
    return res.status(201).json({
      success: true,
      message: "Data successfully submitted.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
