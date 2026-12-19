import fs from "node:fs/promises";
import {
  createManageModuleRecord,
  getManageModuleOptions,
  getManageModuleRecord,
  listManageModuleRecords,
  permanentlyDeleteManageModuleRecord,
  restoreManageModuleRecord,
  softDeleteManageModuleRecord,
  updateManageModuleOrder,
  updateManageModuleRecord,
} from "./manageModule.service.js";

function moduleContext(req) {
  return {
    adminId: Number(req.user?.admin_id || 0),
    roleId: Number(req.activePrivilege?.role_id || 0),
    roleName: req.activePrivilege?.role_name || "",
  };
}

function sendError(res, error) {
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Unable to complete the Manage Modules request.",
  });
}

function getUploadedFiles(req) {
  const uploaded = req.files || {};
  return {
    ...Object.fromEntries(
      Object.entries(uploaded).map(([field, files]) => [field, files?.[0]?.filename || ""])
    ),
    attachment: uploaded.attachment?.[0]?.filename || req.file?.filename || "",
  };
}

export async function listManageModuleRecordsController(req, res) {
  try {
    const result = await listManageModuleRecords(
      req.params.moduleKey,
      req.query,
      moduleContext(req)
    );
    return res.json({ success: true, ...result });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getManageModuleOptionsController(req, res) {
  try {
    const options = await getManageModuleOptions(
      req.params.moduleKey,
      req.query,
      moduleContext(req)
    );
    return res.json({ success: true, data: options });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getManageModuleRecordController(req, res) {
  try {
    const record = await getManageModuleRecord(
      req.params.moduleKey,
      req.params.id,
      moduleContext(req)
    );
    return res.json({ success: true, data: record });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function createManageModuleRecordController(req, res) {
  try {
    const record = await createManageModuleRecord(
      req.params.moduleKey,
      req.body,
      moduleContext(req),
      getUploadedFiles(req)
    );
    return res.status(201).json({
      success: true,
      message: "Record successfully submitted.",
      data: record,
    });
  } catch (error) {
    await removeFailedUploads(req);
    return sendError(res, error);
  }
}

export async function updateManageModuleRecordController(req, res) {
  try {
    const record = await updateManageModuleRecord(
      req.params.moduleKey,
      req.params.id,
      req.body,
      moduleContext(req),
      getUploadedFiles(req)
    );
    return res.json({
      success: true,
      message: "Record successfully updated.",
      data: record,
    });
  } catch (error) {
    await removeFailedUploads(req);
    return sendError(res, error);
  }
}

export async function softDeleteManageModuleRecordController(req, res) {
  try {
    const result = await softDeleteManageModuleRecord(
      req.params.moduleKey,
      req.params.id,
      moduleContext(req)
    );
    return res.json({
      success: true,
      message: "Record moved to Recycle Bin.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function restoreManageModuleRecordController(req, res) {
  try {
    const result = await restoreManageModuleRecord(
      req.params.moduleKey,
      req.params.id,
      moduleContext(req)
    );
    return res.json({
      success: true,
      message: "Record restored successfully.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function permanentlyDeleteManageModuleRecordController(req, res) {
  try {
    const result = await permanentlyDeleteManageModuleRecord(
      req.params.moduleKey,
      req.params.id,
      moduleContext(req)
    );
    return res.json({
      success: true,
      message: "Record permanently deleted.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function updateManageModuleOrderController(req, res) {
  try {
    const result = await updateManageModuleOrder(
      req.params.moduleKey,
      req.params.id,
      req.body.order_preference,
      moduleContext(req)
    );
    return res.json({
      success: true,
      message: "Order successfully updated.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

async function removeFailedUploads(req) {
  const files = [
    req.file,
    ...Object.values(req.files || {}).flat(),
  ].filter((file) => file?.path);

  for (const file of files) {
    try {
      await fs.unlink(file.path);
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("Unable to remove a failed Manage Modules upload:", error.message);
      }
    }
  }
}
