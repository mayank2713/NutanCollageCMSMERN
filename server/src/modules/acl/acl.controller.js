
import {
  getAllACLs,
  getACLById,
  getActiveRoles,
  getActiveModules,
  createACL,
  updateACL,
  deleteACL,
} from "./acl.service.js";

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function getCurrentAdminId(req) {
  const adminId = Number(req.user?.admin_id);

  return Number.isInteger(adminId) && adminId > 0
    ? adminId
    : 0;
}

function getRequestIp(req) {
  return req.ip || req.socket?.remoteAddress || null;
}

function handleControllerError(res, error) {
  const message = error.message || "Something went wrong.";

  let statusCode = 500;

  if (
    message.includes("not found") ||
    message.includes("does not exist")
  ) {
    statusCode = 404;
  } else if (
    message.includes("unique") ||
    message.includes("already exists")
  ) {
    statusCode = 409;
  } else if (
    message.includes("valid") ||
    message.includes("select") ||
    message.includes("required") ||
    message.includes("exceed") ||
    message.includes("must be") ||
    message.includes("provided")
  ) {
    statusCode = 400;
  }

  if (statusCode === 500) {
    console.error("ACL Controller Error:", error);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500
        ? "Internal server error."
        : message,
  });
}

// --------------------------------------------------
// GET: List all active ACL records
// --------------------------------------------------

export async function listACLs(req, res) {
  try {
    const records = await getAllACLs();

    return res.status(200).json({
      success: true,
      message: "ACL records fetched successfully.",
      data: records,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
}

// --------------------------------------------------
// GET: Active roles for dropdown
// --------------------------------------------------

export async function listACLRoles(req, res) {
  try {
    const roles = await getActiveRoles();

    return res.status(200).json({
      success: true,
      message: "Roles fetched successfully.",
      data: roles,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
}

// --------------------------------------------------
// GET: Active modules for dropdown
// --------------------------------------------------

export async function listACLModules(req, res) {
  try {
    const modules = await getActiveModules();

    return res.status(200).json({
      success: true,
      message: "Modules fetched successfully.",
      data: modules,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
}

// --------------------------------------------------
// GET: Single ACL record
// --------------------------------------------------

export async function getACL(req, res) {
  try {
    const record = await getACLById(req.params.id);

    return res.status(200).json({
      success: true,
      message: "ACL record fetched successfully.",
      data: record,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
}

// --------------------------------------------------
// POST: Create ACL
// --------------------------------------------------

export async function addACL(req, res) {
  try {
    const record = await createACL(
      req.body,
      getCurrentAdminId(req),
      getRequestIp(req)
    );

    return res.status(201).json({
      success: true,
      message: "ACL record added successfully.",
      data: record,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
}

// --------------------------------------------------
// PUT: Update ACL
// --------------------------------------------------

export async function editACL(req, res) {
  try {
    const record = await updateACL(
      req.params.id,
      req.body,
      getCurrentAdminId(req),
      getRequestIp(req)
    );

    return res.status(200).json({
      success: true,
      message: "ACL record updated successfully.",
      data: record,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
}

// --------------------------------------------------
// DELETE: Delete ACL
// --------------------------------------------------

export async function removeACL(req, res) {
  try {
    const record = await deleteACL(
      req.params.id,
      getCurrentAdminId(req)
    );

    return res.status(200).json({
      success: true,
      message: "ACL record deleted successfully.",
      data: record,
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
}
