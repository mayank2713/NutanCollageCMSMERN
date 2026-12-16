
import {
  getAllAccessLists,
  getActiveMenus,
  getAccessListById,
  createAccessList,
  updateAccessList,
  deleteAccessList,
} from "./accessList.service.js";

// Temporary user context until authentication is implemented
function getCurrentUserId(req) {
  return Number(
    req.user?.id ??
    req.user?.admin_id ??
    req.user?.userId ??
    0
  );
}

function getClientIp(req) {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ??
    req.socket?.remoteAddress ??
    null
  );
}

// --------------------
// GET all active records
// --------------------
export async function listAccessLists(req, res) {
  try {
    const records = await getAllAccessLists();

    return res.status(200).json({
      success: true,
      data: records,
    });
  } catch (error) {
    console.error("Access List fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch Access List records.",
    });
  }
}

// --------------------
// GET active menus
// --------------------
export async function listAccessListMenus(req, res) {
  try {
    const menus = await getActiveMenus();

    return res.status(200).json({
      success: true,
      data: menus,
    });
  } catch (error) {
    console.error("Access List menu fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch Module dropdown.",
    });
  }
}

// --------------------
// GET single record
// --------------------
export async function getAccessList(req, res) {
  try {
    const record = await getAccessListById(req.params.id);

    return res.status(200).json({
      success: true,
      data: record,
    });
  } catch (error) {
    const status = error.message === "Access List record not found." ? 404 : 400;

    return res.status(status).json({
      success: false,
      message: error.message,
    });
  }
}

// --------------------
// POST create
// --------------------
export async function addAccessList(req, res) {
  try {
    const record = await createAccessList(
      req.body,
      getCurrentUserId(req),
      getClientIp(req)
    );

    return res.status(201).json({
      success: true,
      message: "Access List record created successfully.",
      data: record,
    });
  } catch (error) {
    console.error("Access List create error:", error);

    const status =
      error.message.includes("already exists") ? 409 : 400;

    return res.status(status).json({
      success: false,
      message: error.message,
    });
  }
}

// --------------------
// PUT update
// --------------------
export async function editAccessList(req, res) {
  try {
    const record = await updateAccessList(
      req.params.id,
      req.body,
      getCurrentUserId(req),
      getClientIp(req)
    );

    return res.status(200).json({
      success: true,
      message: "Access List record updated successfully.",
      data: record,
    });
  } catch (error) {
    console.error("Access List update error:", error);

    const status =
      error.message === "Access List record not found."
        ? 404
        : error.message.includes("already exists")
          ? 409
          : 400;

    return res.status(status).json({
      success: false,
      message: error.message,
    });
  }
}

// --------------------
// DELETE
// --------------------
export async function removeAccessList(req, res) {
  try {
    const record = await deleteAccessList(
      req.params.id,
      getCurrentUserId(req)
    );

    return res.status(200).json({
      success: true,
      message: "Access List record deleted successfully.",
      data: record,
    });
  } catch (error) {
    console.error("Access List delete error:", error);

    const status =
      error.message === "Access List record not found."
        ? 404
        : error.message.includes("first you have to delete Access Privilege")
          ? 409
          : 400;

    return res.status(status).json({
      success: false,
      message: error.message,
    });
  }
}
