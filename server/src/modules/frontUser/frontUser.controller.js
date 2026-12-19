import {
  canManageFrontUserDetails,
  getFrontUser,
  hasFrontUserMenuAccess,
  listFrontUsers,
  updateFrontUser,
} from "./frontUser.service.js";

function sendError(res, error) {
  if (!error.statusCode) {
    console.error("Front User request failed:", error);
  }
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Unable to complete the Front User request.",
  });
}

function context(req) {
  return {
    adminId: Number(req.user?.admin_id || 0),
    roleName: req.activePrivilege?.role_name || "",
  };
}

export function requireFrontUserMenuAccess(req, res, next) {
  if (!hasFrontUserMenuAccess(req.activePrivilege)) {
    return res.status(403).json({
      success: false,
      message: "You do not have permission to access Front User.",
    });
  }
  return next();
}

export function requireFrontUserDetailsAccess(req, res, next) {
  if (!canManageFrontUserDetails(req.activePrivilege)) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to view or update user details.",
    });
  }
  return next();
}

export async function listFrontUsersController(req, res) {
  try {
    const result = await listFrontUsers(req.query);
    return res.json({ success: true, ...result });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getFrontUserController(req, res) {
  try {
    const user = await getFrontUser(req.params.userId, req.activePrivilege);
    return res.json({ success: true, data: user });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function updateFrontUserController(req, res) {
  try {
    const user = await updateFrontUser(
      req.params.userId,
      req.body,
      context(req),
      {
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      }
    );
    return res.json({
      success: true,
      message: `Your account ${Number(user.status) === 1 ? "Active" : "Pending"}`,
      data: user,
    });
  } catch (error) {
    return sendError(res, error);
  }
}
