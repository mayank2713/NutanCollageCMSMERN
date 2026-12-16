
import {
  getAllMenuModules,
  getMenuModuleById,
  createMenuModule,
  updateMenuModule,
  deleteMenuModule,
} from "./menuModule.service.js";

// Always use the original numeric admin_id.
// req.user.id is the MongoDB ObjectId, not the legacy admin ID.
function currentUserId(req) {
  const candidates = [
    req.user?.admin_id,
    req.user?.userId,
    req.user?.adminId,
    req.user?.id,
  ];

  for (const value of candidates) {
    if (value === undefined || value === null || value === "") {
      continue;
    }

    const numericId = Number(value);

    if (Number.isSafeInteger(numericId) && numericId > 0) {
      return numericId;
    }
  }

  const error = new Error(
    "Unable to identify the logged-in administrator."
  );
  error.statusCode = 401;
  throw error;
}

function clientIp(req) {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    null
  );
}

function statusFor(error) {
  if (error.statusCode) {
    return error.statusCode;
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return 400;
  }

  if (error.code === 11000) {
    return 409;
  }

  if (error.message?.includes("already exists")) {
    return 409;
  }

  if (error.message?.includes("first you have to delete")) {
    return 409;
  }

  return 500;
}

export async function listMenuModules(req, res) {
  try {
    const data = await getAllMenuModules();

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Menu Modules list error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch Menu Modules.",
    });
  }
}

export async function getMenuModule(req, res) {
  try {
    const data = await getMenuModuleById(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Record not found.",
      });
    }

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Menu Module fetch error:", error);

    return res.status(statusFor(error)).json({
      success: false,
      message: error.message || "Failed to fetch Menu Module.",
    });
  }
}

export async function addMenuModule(req, res) {
  try {
    const data = await createMenuModule(
      req.body,
      currentUserId(req),
      clientIp(req)
    );

    return res.status(201).json({
      success: true,
      message: "Data successfully submitted.",
      data,
    });
  } catch (error) {
    console.error("Menu Modules create error:", error);

    return res.status(statusFor(error)).json({
      success: false,
      message: error.message || "Failed to create Menu Module.",
    });
  }
}

export async function editMenuModule(req, res) {
  try {
    const data = await updateMenuModule(
      req.params.id,
      req.body,
      currentUserId(req),
      clientIp(req)
    );

    return res.json({
      success: true,
      message: "Data successfully updated.",
      data,
    });
  } catch (error) {
    console.error("Menu Modules update error:", error);

    return res.status(statusFor(error)).json({
      success: false,
      message: error.message || "Failed to update Menu Module.",
    });
  }
}

export async function removeMenuModule(req, res) {
  try {
    await deleteMenuModule(
      req.params.id,
      currentUserId(req)
    );

    return res.json({
      success: true,
      message: "Data successfully deleted.",
    });
  } catch (error) {
    console.error("Menu Modules delete error:", error);

    return res.status(statusFor(error)).json({
      success: false,
      message: error.message || "Failed to delete Menu Module.",
    });
  }
}
