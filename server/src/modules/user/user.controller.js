
import {
  getUserList,
  getUserExportList,
  createUser,
  getUserById,
  getUserHistory,
  updateUser,
  permanentlyDeleteUser,
} from "./user.service.js";
import { ROLE_IDS } from "../role/rolePolicy.js";
import {
  isSmtpConfigured,
  sendWelcomeEmail,
} from "../email/email.service.js";

function getCurrentUserId(req) {
  return Number(
    req.user?.admin_id ??
    req.user?.id ??
    req.user?.SERIALNO ??
    0
  );
}

function getCurrentRoleId(req) {
  const primaryRoleId = Number(
    req.activePrivilege?.primary_role_id ?? 0
  );

  if (primaryRoleId === ROLE_IDS.SUPER_ADMIN) {
    return primaryRoleId;
  }

  return Number(
    req.activePrivilege?.role_id ??
      req.user?.admin_upm_id ??
      req.user?.roleId ??
      req.user?.upm_id ??
      0
  );
}

function getErrorStatus(error) {
  const message = String(error?.message || "");

  if (message === "User record not found.") return 404;

  if (
    message.includes("not allowed") ||
    message.includes("not authorized")
  ) {
    return 403;
  }

  if (
    message.includes("already registered") ||
    message.includes("already exists") ||
    message.includes("already assigned") ||
    message.includes("already exists for this department")
  ) {
    return 409;
  }

  return 400;
}

// GET /api/users
export async function listUsers(req, res) {
  try {
    const result = await getUserList({
      currentRoleId: getCurrentRoleId(req),
      roleId: req.query.roleId ?? "",
      status: req.query.status ?? "",
      search: req.query.search ?? "",
      page: req.query.page ?? 1,
    });

    return res.status(200).json({
      success: true,
      message: "User list retrieved successfully.",
      data: result.records,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("User list error:", error);

    const statusCode = getErrorStatus(error);

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to retrieve users.",
    });
  }
}

// GET /api/users/export/excel
export async function exportUsersToExcel(req, res) {
  try {
    const users = await getUserExportList({
      currentRoleId: getCurrentRoleId(req),
      roleId: req.query.roleId ?? "",
      status: req.query.status ?? "",
      search: req.query.search ?? "",
    });

    const escapeCell = (value) => {
      let text = String(value ?? "");

      // Prevent spreadsheet formula interpretation.
      if (/^[\s]*[=+\-@]/.test(text)) {
        text = `'${text}`;
      }

      return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    };

    const headers = [
      "Sr.No.",
      "Name",
      "Designation",
      "Username",
      "Email",
      "Mobile",
      "User Level/Role",
      "Status",
      "Department",
    ];

    const headerRow = `<tr>${headers
      .map((header) => `<th>${escapeCell(header)}</th>`)
      .join("")}</tr>`;

    const dataRows = users.map((user, index) => {
      const values = [
        index + 1,
        `${user.admin_fname || ""} ${user.admin_lname || ""}`.trim(),
        user.designation_name || "-",
        user.admin_username || "",
        user.admin_email || "",
        user.admin_mobile || "",
        user.upm_name || "-",
        Number(user.admin_status) === 1 ? "Active" : "Inactive",
        user.department_name || "-",
      ];

      return `<tr>${values
        .map((value) => `<td>${escapeCell(value)}</td>`)
        .join("")}</tr>`;
    });

    const workbookHtml = `
      <html>
        <head>
          <meta charset="UTF-8">
        </head>
        <body>
          <table border="1">
            ${headerRow}
            ${dataRows.join("")}
          </table>
        </body>
      </html>
    `;

    res.setHeader(
      "Content-Type",
      "application/vnd.ms-excel; charset=utf-8"
    );

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="User-Data.xls"'
    );

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send("\uFEFF" + workbookHtml);
  } catch (error) {
    console.error("User Excel export error:", error);

    const statusCode = getErrorStatus(error);

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to export users.",
    });
  }
}

// POST /api/users
export async function addUser(req, res) {
  try {
    const user = await createUser({
      payload: req.body,
      currentRoleId: getCurrentRoleId(req),
      createdBy: getCurrentUserId(req),
    });

    const temporaryPassword =
      user?.temporaryPassword ||
      user?.temporary_password ||
      req.body?.temporaryPassword ||
      req.body?.temporary_password ||
      req.body?.password ||
      "";
    const recipientEmail = String(user?.admin_email || "").trim();
    const clientUrl = (
      process.env.CLIENT_URL || "http://127.0.0.1:5175"
    ).replace(/\/+$/, "");

    let emailDelivery = { attempted: false, sent: false };
    if (recipientEmail && temporaryPassword && isSmtpConfigured()) {
      const emailResult = await sendWelcomeEmail({
        to: recipientEmail,
        name: `${user?.admin_fname || ""} ${user?.admin_lname || ""}`.trim(),
        username: user?.admin_username,
        temporaryPassword,
        loginUrl: `${clientUrl}/login`,
      });
      emailDelivery = {
        attempted: true,
        sent: emailResult.ok,
        ...(emailResult.ok ? {} : { error: "Welcome email delivery failed." }),
      };
    }

    return res.status(201).json({
      success: true,
      message: "User account created successfully.",
      data: user,
      emailDelivery,
    });
  } catch (error) {
    console.error("User creation failed.", { code: error.code });

    return res.status(getErrorStatus(error)).json({
      success: false,
      message: error.message || "Failed to create user.",
    });
  }
}

// GET /api/users/:id
export async function getUser(req, res) {
  try {
    const user = await getUserById({
      adminId: req.params.id,
      currentRoleId: getCurrentRoleId(req),
    });

    return res.status(200).json({
      success: true,
      message: "User details retrieved successfully.",
      data: user,
    });
  } catch (error) {
    console.error("User details error:", error);

    return res.status(getErrorStatus(error)).json({
      success: false,
      message: error.message || "Failed to retrieve user details.",
    });
  }
}

// GET /api/users/:id/history
export async function getUserHistoryController(req, res) {
  try {
    const history = await getUserHistory({
      adminId: req.params.id,
      currentRoleId: getCurrentRoleId(req),
    });

    return res.status(200).json({
      success: true,
      message: "User history retrieved successfully.",
      data: history,
    });
  } catch (error) {
    console.error("User history error:", error);

    return res.status(getErrorStatus(error)).json({
      success: false,
      message: error.message || "Failed to retrieve user history.",
    });
  }
}

// PUT /api/users/:id
export async function editUser(req, res) {
  try {
    const user = await updateUser({
      adminId: req.params.id,
      payload: req.body,
      currentRoleId: getCurrentRoleId(req),
      updatedBy: getCurrentUserId(req),
    });

    return res.status(200).json({
      success: true,
      message: "User details updated successfully.",
      data: user,
    });
  } catch (error) {
    console.error("User update error:", error);

    return res.status(getErrorStatus(error)).json({
      success: false,
      message: error.message || "Failed to update user.",
    });
  }
}

export async function deleteUserController(req, res) {
  try {
    const actorUserId = getCurrentUserId(req);
    const actorPrimaryRoleId = Number(req.activePrivilege?.primary_role_id ?? 0);
    const confirmSuperAdmin =
      req.body?.confirmSuperAdmin === true ||
      req.query?.confirmSuperAdmin === "true";

    const result = await permanentlyDeleteUser(
      req.params.id,
      actorUserId,
      actorPrimaryRoleId,
      { confirmSuperAdmin }
    );

    return res.status(200).json({
      success: true,
      message: "User permanently deleted.",
      data: result,
    });
  } catch (error) {
    console.error("User permanent deletion error:", error);

    return res.status(getErrorStatus(error)).json({
      success: false,
      message: error.message || "Failed to permanently delete user.",
    });
  }
}

// Compatibility exports for existing imports.
export const getUserListController = listUsers;
export const createUserController = addUser;
export const getUserController = getUser;
export const updateUserController = editUser;
