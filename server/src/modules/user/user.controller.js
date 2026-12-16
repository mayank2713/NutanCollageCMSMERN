
import {
  getUserList,
  getUserExportList,
  createUser,
  getUserById,
  getUserHistory,
  updateUser,
} from "./user.service.js";

function getCurrentUserId(req) {
  return Number(
    req.user?.admin_id ??
    req.user?.id ??
    req.user?.SERIALNO ??
    0
  );
}

function getCurrentRoleId(req) {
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

    return res.status(400).json({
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
      "User Code",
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

    return res.status(400).json({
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

    return res.status(201).json({
      success: true,
      message: "User account created successfully.",
      data: user,
    });
  } catch (error) {
    console.error("User creation error:", error);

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

// Compatibility exports for existing imports.
export const getUserListController = listUsers;
export const createUserController = addUser;
export const getUserController = getUser;
export const updateUserController = editUser;
