
import {
  listFrontMenus,
  getFrontMenuOptions,
  getFrontMenuById,
  createFrontMenu,
  updateFrontMenu,
  saveFrontMenuHierarchy,
  deleteFrontMenu,
} from "./frontMenu.service.js";

function currentAdminId(req) {
  // auth.middleware.js supplies numeric admin_id as well as MongoDB id.
  return Number(
    req.user?.admin_id ??
    req.user?.adminId ??
    req.user?.userId ??
    0
  );
}

function sendError(res, error) {
  return res.status(error.statusCode || 400).json({
    success: false,
    message: error.message || "Something went wrong.",
  });
}

export async function getFrontMenus(req, res) {
  try {
    const menus = await listFrontMenus(req.query.location);
    return res.json({ success: true, data: menus });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getFrontMenuOptionsController(req, res) {
  try {
    const options = await getFrontMenuOptions();
    return res.json({ success: true, data: options });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getFrontMenuController(req, res) {
  try {
    const menu = await getFrontMenuById(req.params.id);
    return res.json({ success: true, data: menu });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function createFrontMenuController(req, res) {
  try {
    const menu = await createFrontMenu(req.body, currentAdminId(req));
    return res.status(201).json({
      success: true,
      message: "Data successfully submitted.",
      data: menu,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function updateFrontMenuController(req, res) {
  try {
    const menu = await updateFrontMenu(
      req.params.id,
      req.body,
      currentAdminId(req)
    );

    return res.json({
      success: true,
      message: "Data successfully updated.",
      data: menu,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function saveFrontMenuHierarchyController(req, res) {
  try {
    const result = await saveFrontMenuHierarchy(req.body.data ?? req.body);
    return res.json({
      success: true,
      message: "Data successfully updated.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function deleteFrontMenuController(req, res) {
  try {
    const result = await deleteFrontMenu(req.params.id);
    return res.json({
      success: true,
      message: "Data successfully deleted.",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
