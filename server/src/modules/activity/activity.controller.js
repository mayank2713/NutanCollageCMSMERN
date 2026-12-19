import {
  createActivity,
  createActivityBudget,
  deleteActivity,
  exportActivityOverviewRows,
  exportActivityRows,
  getActivityTypeLabel,
  getActivityBudget,
  getActivityOptions,
  getActivityRecord,
  listActivityOverview,
  listActivityRecords,
  updateActivity,
} from "./activity.service.js";

function context(req) {
  return {
    adminId: Number(req.user?.admin_id || 0),
    roleId: Number(req.activePrivilege?.role_id || 0),
    departmentId: Number(req.activePrivilege?.scope?.department_id || 0),
  };
}

function sendError(res, error) {
  if (!error.statusCode) {
    console.error("Manage Activity request failed:", error);
  }
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Unable to complete the Manage Activity request.",
  });
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function spreadsheet(rows, headings) {
  const header = `<tr>${headings.map((item) => `<th>${escapeHtml(item)}</th>`).join("")}</tr>`;
  const body = rows.map((row) =>
    `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`
  ).join("");
  return `<!doctype html><html><head><meta charset="utf-8"></head><body><table border="1">${header}${body}</table></body></html>`;
}

function formatLegacyDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${day}-${month}-${date.getUTCFullYear()}`;
}

export async function listActivityOverviewController(req, res) {
  try {
    const result = await listActivityOverview(req.query, context(req));
    return res.json({
      success: true,
      data: result.records,
      total: result.total,
      page: result.page,
      perPage: result.perPage,
      permissions: result.permissions,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getActivityOptionsController(req, res) {
  try {
    const options = await getActivityOptions(req.query, context(req));
    return res.json({ success: true, data: options });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function listActivityRecordsController(req, res) {
  try {
    const result = await listActivityRecords(req.query, context(req));
    return res.json({
      success: true,
      data: result.records,
      total: result.total,
      page: result.page,
      perPage: result.perPage,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getActivityRecordController(req, res) {
  try {
    const record = await getActivityRecord(req.params.id, context(req));
    return res.json({ success: true, data: record });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function createActivityController(req, res) {
  try {
    const record = await createActivity(req.body, context(req), req.ip);
    return res.status(201).json({
      success: true,
      message: "Data successfully submitted",
      data: record,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function updateActivityController(req, res) {
  try {
    const record = await updateActivity(
      req.params.id,
      req.body,
      context(req),
      req.ip
    );
    return res.json({
      success: true,
      message: "Data Updated successfully",
      data: record,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function deleteActivityController(req, res) {
  try {
    const result = await deleteActivity(req.params.id, context(req), req.ip);
    return res.json({
      success: true,
      message: "Activity deleted successfully",
      data: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getActivityBudgetController(req, res) {
  try {
    const budget = await getActivityBudget(
      req.params.outputId,
      req.params.departmentId,
      context(req)
    );
    return res.json({ success: true, data: budget });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function createActivityBudgetController(req, res) {
  try {
    const budget = await createActivityBudget(req.body, context(req));
    return res.status(201).json({
      success: true,
      message: "Data successfully submitted",
      data: budget,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function exportActivityOverviewController(req, res) {
  try {
    const records = await exportActivityOverviewRows(req.body, context(req));
    const rows = records.map((record, index) => [
      index + 1,
      record.group_title,
      record.outcome_description,
      record.output,
      record.department_name || "--",
      record.activity_count || 0,
      Number(record.is_budget_required) === 1
        ? "Yes"
        : Number(record.is_budget_required) === 2
          ? "No"
          : "Yet to enter",
    ]);
    res.setHeader("Content-Type", "application/vnd.ms-excel; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="Departmentactivity.xls"'
    );
    return res.send(spreadsheet(rows, [
      "Sr.No.",
      "Sankalp Head",
      "Outcome",
      "Output",
      "Department",
      "Created No Of Activity",
      "Extra Budget Required",
    ]));
  } catch (error) {
    return sendError(res, error);
  }
}

export async function exportActivityRecordsController(req, res) {
  try {
    const records = await exportActivityRows(req.body, context(req));
    const rows = records.map((record, index) => [
      index + 1,
      record.group_title,
      record.outcome_description,
      record.output,
      record.department_name_hi || record.department_name,
      record.description,
      (record.dependent_departments || []).join(", ") || "--",
      getActivityTypeLabel(record.activity_type),
      formatLegacyDate(record.start_date),
      formatLegacyDate(record.end_date),
    ]);
    res.setHeader("Content-Type", "application/vnd.ms-excel; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="Activity_List.xls"'
    );
    return res.send(spreadsheet(rows, [
      "Sr.No.",
      "Sankalp Head",
      "Outcome",
      "Output",
      "Nodal Department",
      "Activity",
      "Dependent Department(s)",
      "Activity Type",
      "Planned Start Date",
      "Planned End Date",
    ]));
  } catch (error) {
    return sendError(res, error);
  }
}

export function requireActivityAccess(req, res, next) {
  const menuIds = req.activePrivilege?.menu_ids || [];
  if (!menuIds.some((id) => Number(id) === 301)) {
    return res.status(403).json({
      success: false,
      message: "You do not have permission to access Manage Activity.",
    });
  }
  return next();
}
