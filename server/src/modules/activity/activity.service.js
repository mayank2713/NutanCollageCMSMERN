import Counter from "../menu/counter.model.js";
import { getNextSequence } from "../../utils/counter.util.js";
import {
  Activity,
  ActivityDependency,
  ActivityGroup,
  ActivityLog,
  ActivityOutcome,
  ActivityOutput,
  ActivityOutputBudget,
  ActivityOutputDepartment,
  ActivityProgress,
  ActivityProgressHistory,
  Department,
} from "./activity.model.js";

const PAGE_SIZE = 100;
const ACTIVITY_PAGE_SIZE = 10;
const DEPARTMENT_ROLES = new Set([4, 5]);
const ACTIVITY_TYPES = new Set([1, 2, 3, 4]);
const LEGACY_MODELS = {
  Activity,
  ActivityDependency,
  ActivityGroup,
  ActivityLog,
  ActivityOutcome,
  ActivityOutput,
  ActivityOutputBudget,
  ActivityOutputDepartment,
  ActivityProgress,
  ActivityProgressHistory,
  Department,
};

function failure(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function parseId(value, label) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw failure(`${label} must be a positive integer.`);
  }
  return id;
}

function optionalId(value, label) {
  return value === undefined || value === null || value === ""
    ? null
    : parseId(value, label);
}

function parsePage(value, pageSize) {
  const page = Number(value || 1);
  if (!Number.isInteger(page) || page < 1) {
    throw failure("Page must be a positive integer.");
  }
  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseIsoDate(value, label, required) {
  if (value === undefined || value === null || value === "") {
    if (required) throw failure(`${label} is required.`);
    return null;
  }

  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw failure(`${label} must use YYYY-MM-DD format.`);
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw failure(`${label} must be a valid calendar date.`);
  }
  return date;
}

function normalizeActivityInput(input, { editing = false } = {}) {
  const description = String(input.description ?? "").trim();
  if (description.length < 10 || description.length > 1000) {
    throw failure("Activity must be between 10 and 1000 characters.");
  }

  const activityType = Number(input.activityType ?? input.activity_type ?? 0);
  if (!ACTIVITY_TYPES.has(activityType)) {
    throw failure("Select a valid Activity Type.");
  }

  const startDate = parseIsoDate(
    input.startDate ?? input.output_s_date,
    "Planned Start Date",
    true
  );
  const endDate = parseIsoDate(
    input.endDate ?? input.output_e_date,
    "Planned End Date",
    activityType !== 4
  );
  if (endDate && endDate.getTime() <= startDate.getTime()) {
    throw failure("Planned End Date must be after Planned Start Date.");
  }

  let status = 1;
  if (editing) {
    status = Number(input.status);
    if (![0, 1].includes(status)) {
      throw failure("Select a valid Activity Status.");
    }
  }

  let dependencyIds;
  const dependencyInput = input.dependencyIds ?? input.dependency;
  if (dependencyInput !== undefined) {
    const rawIds = Array.isArray(dependencyInput) ? dependencyInput : [dependencyInput];
    dependencyIds = rawIds
      .filter((id) => id !== "" && id !== null && id !== undefined)
      .map((id) => parseId(id, "Dependent Department"));
    if (new Set(dependencyIds).size !== dependencyIds.length) {
      throw failure("A dependent department can only be selected once.");
    }
  }

  return {
    description,
    activityType,
    startDate,
    endDate,
    status,
    dependencyIds,
  };
}

function roleDepartmentId(context) {
  if (!DEPARTMENT_ROLES.has(Number(context.roleId))) return null;
  const departmentId = Number(context.departmentId);
  if (!Number.isSafeInteger(departmentId) || departmentId < 1) {
    throw failure("Your active role has no valid department assignment.", 403);
  }
  return departmentId;
}

function overviewFilters(query = {}, context = {}) {
  const roleId = Number(context.roleId);
  const filter = {
    status: 1,
  };
  const departmentId = roleDepartmentId(context);
  if (departmentId) filter["mapping.fk_dept_id"] = departmentId;

  const groupId = optionalId(query.groupId ?? query.sGroup, "Sankalp Head");
  const outcomeId = optionalId(query.outcomeId ?? query.sOutcomeEn, "Outcome");
  const selectedDepartment = optionalId(
    query.departmentId ?? query.department,
    "Department"
  );
  if (groupId) filter.fk_group_id = groupId;
  if (outcomeId) filter.fk_outcome_id = outcomeId;
  if (selectedDepartment) {
    if (departmentId && selectedDepartment !== departmentId) {
      throw failure("You can only view activities assigned to your department.", 403);
    }
    filter["mapping.fk_dept_id"] = selectedDepartment;
  }

  if (roleId === 1 && query.status !== undefined && query.status !== "") {
    const status = Number(query.status);
    if (![0, 1].includes(status)) throw failure("Select a valid Output Status.");
    filter.status = status;
  }

  const mapped = query.mapped ?? query.sMapped;
  if (mapped !== undefined && mapped !== "") {
    if (!["0", "1", 0, 1].includes(mapped)) {
      throw failure("Select a valid dependent-department filter.");
    }
    filter["mapping.fk_activity_id"] =
      Number(mapped) === 1 ? { $ne: null } : null;
  }

  const activityCreated = query.activityCreated ?? query.type;
  if (activityCreated !== undefined && activityCreated !== "") {
    if (!["1", "2", 1, 2].includes(activityCreated)) {
      throw failure("Select a valid Activity Created filter.");
    }
    filter.activity_count = Number(activityCreated) === 1 ? { $gte: 1 } : 0;
  }

  const search = String(query.search ?? query.sTitle ?? "").trim();
  if (search) {
    filter.output = { $regex: escapeRegex(search), $options: "i" };
  }

  return filter;
}

export function buildOverviewPipeline(query = {}, context = {}, options = {}) {
  const match = overviewFilters(query, context);
  const pipeline = [
    {
      $lookup: {
        from: "tbl_output_dept",
        localField: "output_id",
        foreignField: "fk_output_id",
        as: "mapping",
      },
    },
    { $unwind: "$mapping" },
    {
      $lookup: {
        from: "tbl_outcome",
        localField: "fk_outcome_id",
        foreignField: "outcome_id",
        as: "outcome",
      },
    },
    { $unwind: "$outcome" },
    {
      $lookup: {
        from: "tbl_group",
        localField: "fk_group_id",
        foreignField: "group_id",
        as: "group",
      },
    },
    { $unwind: "$group" },
    {
      $lookup: {
        from: "m_department",
        localField: "mapping.fk_dept_id",
        foreignField: "department_id",
        as: "department",
      },
    },
    { $unwind: "$department" },
    {
      $lookup: {
        from: "tbl_activity",
        let: {
          departmentId: "$mapping.fk_dept_id",
          groupId: "$fk_group_id",
          outcomeId: "$fk_outcome_id",
          outputId: "$output_id",
        },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$fk_department", "$$departmentId"] },
                  { $eq: ["$fk_group_id", "$$groupId"] },
                  { $eq: ["$fk_outcome_id", "$$outcomeId"] },
                  { $eq: ["$fk_output_id", "$$outputId"] },
                ],
              },
              status: 1,
            },
          },
          { $count: "count" },
        ],
        as: "activityAggregate",
      },
    },
    {
      $lookup: {
        from: "tbl_output_budget",
        let: {
          outputId: "$output_id",
          departmentId: "$mapping.fk_dept_id",
        },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$fk_output_id", "$$outputId"] },
                  { $eq: ["$fk_dept_id", "$$departmentId"] },
                ],
              },
            },
          },
          { $limit: 1 },
        ],
        as: "budgetRecord",
      },
    },
    {
      $addFields: {
        activity_count: {
          $ifNull: [{ $arrayElemAt: ["$activityAggregate.count", 0] }, 0],
        },
        is_budget_required: {
          $arrayElemAt: ["$budgetRecord.is_budget_required", 0],
        },
      },
    },
    {
      $match: {
        ...match,
        "department.department_status": 1,
        "department.is_delete": { $in: [0, "0"] },
      },
    },
    {
      $project: {
        _id: 0,
        output_id: 1,
        fk_group_id: 1,
        fk_outcome_id: 1,
        fk_department: "$mapping.fk_dept_id",
        fk_activity_id: "$mapping.fk_activity_id",
        output: 1,
        status: 1,
        department_name: "$department.department_name",
        group_title: "$group.tittle",
        outcome_description: "$outcome.description",
        activity_count: 1,
        is_budget_required: 1,
      },
    },
    { $sort: { output_id: -1, fk_department: 1 } },
  ];

  if (options.paginate === false) return pipeline;

  const { skip, pageSize } = parsePage(options.page ?? query.page, PAGE_SIZE);
  pipeline.push({
    $facet: {
      records: [{ $skip: skip }, { $limit: pageSize }],
      total: [{ $count: "count" }],
    },
  });
  return pipeline;
}

function activityListMatch(query = {}, context = {}) {
  const filter = {};
  const roleDepartment = roleDepartmentId(context);
  if (DEPARTMENT_ROLES.has(Number(context.roleId))) {
    filter.added_by = parseId(context.adminId, "Admin");
  }

  const outputId = optionalId(query.outputId, "Output");
  const groupId = optionalId(query.groupId, "Sankalp Head");
  const outcomeId = optionalId(query.outcomeId, "Outcome");
  const departmentId = optionalId(query.departmentId, "Department");
  if (outputId) filter.fk_output_id = outputId;
  if (groupId) filter.fk_group_id = groupId;
  if (outcomeId) filter.fk_outcome_id = outcomeId;
  if (departmentId) {
    if (roleDepartment && departmentId !== roleDepartment) {
      throw failure("You can only view activities assigned to your department.", 403);
    }
    filter.fk_department = departmentId;
  }
  if (query.status !== undefined && query.status !== "") {
    const status = Number(query.status);
    if (![0, 1].includes(status)) throw failure("Select a valid Activity Status.");
    filter.status = status;
  }
  return filter;
}

export function buildActivityListPipeline(query = {}, context = {}, options = {}) {
  const match = activityListMatch(query, context);
  const pipeline = [
    { $match: match },
    {
      $lookup: {
        from: "tbl_group",
        localField: "fk_group_id",
        foreignField: "group_id",
        as: "group",
      },
    },
    { $unwind: { path: "$group", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "tbl_outcome",
        localField: "fk_outcome_id",
        foreignField: "outcome_id",
        as: "outcome",
      },
    },
    { $unwind: { path: "$outcome", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "tbl_output",
        localField: "fk_output_id",
        foreignField: "output_id",
        as: "output",
      },
    },
    { $unwind: { path: "$output", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "m_department",
        localField: "fk_department",
        foreignField: "department_id",
        as: "department",
      },
    },
    { $unwind: { path: "$department", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "tbl_activity_dependency",
        localField: "activity_id",
        foreignField: "fk_activity_id",
        as: "dependencies",
      },
    },
    {
      $lookup: {
        from: "m_department",
        localField: "dependencies.fk_department_id",
        foreignField: "department_id",
        as: "dependentDepartments",
      },
    },
    {
      $lookup: {
        from: "tbl_activity_dependency",
        let: { activityId: "$activity_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$fk_activity_id", "$$activityId"] },
              status: { $gt: 0 },
            },
          },
          { $limit: 1 },
        ],
        as: "lockedDependency",
      },
    },
    {
      $lookup: {
        from: "tbl_activity_progress",
        let: { activityId: "$activity_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$fk_activity_id", "$$activityId"] },
            },
          },
          { $limit: 1 },
        ],
        as: "progressRecords",
      },
    },
    {
      $lookup: {
        from: "tbl_activity_progress_history",
        let: { activityId: "$activity_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$fk_activity_id", "$$activityId"] },
            },
          },
          { $limit: 1 },
        ],
        as: "progressHistory",
      },
    },
    {
      $project: {
        _id: 0,
        activity_id: 1,
        fk_department: 1,
        fk_group_id: 1,
        fk_outcome_id: 1,
        fk_output_id: 1,
        description: 1,
        start_date: 1,
        end_date: 1,
        status: 1,
        activity_type: 1,
        group_title: "$group.tittle",
        outcome_description: "$outcome.description",
        output: "$output.output",
        department_name: "$department.department_name",
        department_name_hi: "$department.department_name_hi",
        dependent_departments: {
          $map: {
            input: "$dependentDepartments",
            as: "dependentDepartment",
            in: {
              $ifNull: [
                "$$dependentDepartment.department_name_hi",
                "$$dependentDepartment.department_name",
              ],
            },
          },
        },
        dependencies_locked: { $gt: [{ $size: "$lockedDependency" }, 0] },
        has_progress: {
          $or: [
            { $gt: [{ $size: "$progressRecords" }, 0] },
            { $gt: [{ $size: "$progressHistory" }, 0] },
          ],
        },
      },
    },
    { $sort: { activity_id: -1 } },
  ];

  const search = String(query.search ?? query.sTitle ?? "").trim();
  if (search) {
    pipeline.splice(1, 0, {
      $lookup: {
        from: "tbl_output",
        localField: "fk_output_id",
        foreignField: "output_id",
        as: "searchOutput",
      },
    });
    pipeline.splice(2, 0, {
      $match: {
        "searchOutput.output": { $regex: escapeRegex(search), $options: "i" },
      },
    });
  }

  if (options.paginate === false) return pipeline;

  const { skip, pageSize } = parsePage(
    options.page ?? query.page,
    ACTIVITY_PAGE_SIZE
  );
  pipeline.push({
    $facet: {
      records: [{ $skip: skip }, { $limit: pageSize }],
      total: [{ $count: "count" }],
    },
  });
  return pipeline;
}

async function nextLegacyId(model, primaryKey, counterName) {
  const latest = await model
    .findOne({})
    .sort({ [primaryKey]: -1 })
    .select({ [primaryKey]: 1 })
    .lean();
  const currentMax = Number(latest?.[primaryKey] || 0);
  await Counter.updateOne(
    { _id: counterName },
    { $max: { sequence_value: currentMax } },
    { upsert: true }
  );
  return getNextSequence(counterName);
}

async function activeOutputContext(input, models = LEGACY_MODELS) {
  const outputId = parseId(input.outputId ?? input.output_id, "Output");
  const groupId = parseId(input.groupId ?? input.group_id, "Sankalp Head");
  const outcomeId = parseId(input.outcomeId ?? input.outcome_id, "Outcome");
  const departmentId = parseId(
    input.departmentId ?? input.department_id,
    "Nodal Department"
  );

  const [output, outcome, department, mapping] = await Promise.all([
    models.ActivityOutput.findOne({
      output_id: outputId,
      fk_group_id: groupId,
      fk_outcome_id: outcomeId,
      status: 1,
    }).lean(),
    models.ActivityOutcome.findOne({
      outcome_id: outcomeId,
      fk_group_id: groupId,
    }).lean(),
    models.Department.findOne({
      department_id: departmentId,
      department_status: 1,
      is_delete: { $in: ["0", 0] },
    }).lean(),
    models.ActivityOutputDepartment.findOne({
      fk_output_id: outputId,
      fk_dept_id: departmentId,
    }).lean(),
  ]);
  if (!output || !outcome || !department || !mapping) {
    throw failure("The selected Output and department assignment is unavailable.", 404);
  }

  return {
    outputId,
    groupId,
    outcomeId,
    departmentId,
    mapping,
  };
}

async function normalizeDependencies(
  dependencyIds,
  departmentId,
  context,
  mapping,
  models = LEGACY_MODELS
) {
  if (!dependencyIds?.length) return [];
  if (mapping.fk_activity_id !== null && mapping.fk_activity_id !== undefined) {
    throw failure("Dependent departments are not available for this output mapping.", 409);
  }
  if (Number(context.roleId) === 4 && dependencyIds.includes(departmentId)) {
    throw failure("The nodal department cannot be selected as a dependent department.");
  }
  const departments = await models.Department.find({
    department_id: { $in: dependencyIds },
    department_status: 1,
    is_delete: { $in: ["0", 0] },
  })
    .select({ department_id: 1 })
    .lean();
  if (departments.length !== dependencyIds.length) {
    throw failure("One or more selected dependent departments are unavailable.", 422);
  }
  return dependencyIds;
}

async function getDependencies(activityId, models = LEGACY_MODELS) {
  return models.ActivityDependency.find({ fk_activity_id: activityId })
    .sort({ id: 1 })
    .lean();
}

async function appendActivityLog(
  activity,
  dependencies,
  logType,
  context,
  ipAddress,
  models = LEGACY_MODELS
) {
  const snapshot = typeof activity.toObject === "function"
    ? activity.toObject()
    : { ...activity };
  delete snapshot._id;
  delete snapshot.__v;
  delete snapshot.activity_id;

  const id = await nextLegacyId(models.ActivityLog, "id", "activityLogId");
  await models.ActivityLog.create({
    ...snapshot,
    id,
    fk_activity_id: activity.activity_id,
    activity_dependency: dependencies
      .map((item) => item.fk_department_id)
      .join(","),
    log_type: logType,
    ip_address: ipAddress || null,
    log_added_by: parseId(context.adminId, "Admin"),
    log_added_date: new Date(),
  });
}

export async function listActivityOverview(query = {}, context = {}, models = LEGACY_MODELS) {
  const pageInfo = parsePage(query.page, PAGE_SIZE);
  const [result = {}] = await models.ActivityOutput.aggregate(
    buildOverviewPipeline(query, context, { page: pageInfo.page })
  );
  const records = result.records || [];
  return {
    records,
    total: result.total?.[0]?.count || 0,
    page: pageInfo.page,
    perPage: PAGE_SIZE,
    permissions: {
      canSetBudget: Number(context.roleId) === 4,
      canFilterOutputStatus: Number(context.roleId) === 1,
      canSelectDepartment: Number(context.roleId) === 1,
    },
  };
}

export async function exportActivityOverviewRows(
  query = {},
  context = {},
  models = LEGACY_MODELS
) {
  return models.ActivityOutput.aggregate(
    buildOverviewPipeline(query, context, { paginate: false })
  );
}

export async function getActivityOptions(query = {}, context = {}, models = LEGACY_MODELS) {
  const groupId = optionalId(query.groupId, "Sankalp Head");
  const outcomeId = optionalId(query.outcomeId, "Outcome");
  const departmentScope = roleDepartmentId(context);
  const departmentFilter = {
    department_status: 1,
    is_delete: { $in: ["0", 0] },
  };
  if (departmentScope) departmentFilter.department_id = departmentScope;

  const dependencyFilter = {
    department_status: 1,
    is_delete: { $in: ["0", 0] },
  };
  if (Number(context.roleId) === 4) {
    dependencyFilter.department_id = { $ne: departmentScope };
  }
  const [groups, outcomes, outputs, departments, dependencies] = await Promise.all([
    models.ActivityGroup.find({})
      .select({ group_id: 1, tittle: 1 })
      .sort({ group_id: 1 })
      .lean(),
    models.ActivityOutcome.find(groupId ? { fk_group_id: groupId } : {})
      .select({ outcome_id: 1, fk_group_id: 1, description: 1 })
      .sort({ outcome_id: 1 })
      .lean(),
    models.ActivityOutput.find(outcomeId ? { fk_outcome_id: outcomeId } : {})
      .select({ output_id: 1, fk_group_id: 1, fk_outcome_id: 1, output: 1, status: 1 })
      .sort({ output_id: 1 })
      .lean(),
    models.Department.find(departmentFilter)
      .select({ department_id: 1, department_name: 1, department_name_hi: 1 })
      .sort({ department_name: 1 })
      .lean(),
    models.Department.find(dependencyFilter)
      .select({ department_id: 1, department_name: 1, department_name_hi: 1 })
      .sort({ department_name: 1 })
      .lean(),
  ]);

  return { groups, outcomes, outputs, departments, dependencies };
}

export async function listActivityRecords(query = {}, context = {}, models = LEGACY_MODELS) {
  const pageInfo = parsePage(query.page, ACTIVITY_PAGE_SIZE);
  const [result = {}] = await models.Activity.aggregate(
    buildActivityListPipeline(query, context, { page: pageInfo.page })
  );
  return {
    records: result.records || [],
    total: result.total?.[0]?.count || 0,
    page: pageInfo.page,
    perPage: ACTIVITY_PAGE_SIZE,
  };
}

export async function exportActivityRows(
  query = {},
  context = {},
  models = LEGACY_MODELS
) {
  return models.Activity.aggregate(
    buildActivityListPipeline(query, context, { paginate: false })
  );
}

export async function getActivityRecord(idInput, context = {}, models = LEGACY_MODELS) {
  const activityId = parseId(idInput, "Activity ID");
  const match = { activity_id: activityId };
  if (DEPARTMENT_ROLES.has(Number(context.roleId))) {
    match.added_by = parseId(context.adminId, "Admin");
  }
  const activity = await models.Activity.findOne(match).lean();
  if (!activity) throw failure("Activity record not found.", 404);

  const [dependencies, mapping] = await Promise.all([
    getDependencies(activityId, models),
    models.ActivityOutputDepartment.findOne({
      fk_output_id: activity.fk_output_id,
      fk_dept_id: activity.fk_department,
    }).lean(),
  ]);

  return {
    ...activity,
    dependencyIds: dependencies.map((item) => item.fk_department_id),
    dependenciesLocked: dependencies.some((item) => Number(item.status) > 0),
    canSelectDependencies: Boolean(
      mapping && mapping.fk_activity_id === null
    ),
  };
}

export async function createActivity(input = {}, context = {}, ipAddress = "", models = LEGACY_MODELS) {
  const normalized = normalizeActivityInput(input);
  const parent = await activeOutputContext(input, models);
  const roleDepartment = roleDepartmentId(context);
  if (roleDepartment && roleDepartment !== parent.departmentId) {
    throw failure("You can only add activities for your assigned department.", 403);
  }
  const dependencyIds = await normalizeDependencies(
    normalized.dependencyIds || [],
    parent.departmentId,
    context,
    parent.mapping,
    models
  );
  const activityId = await nextLegacyId(
    models.Activity,
    "activity_id",
    "activityId"
  );
  const now = new Date();
  const record = await models.Activity.create({
    activity_id: activityId,
    fk_department: parent.departmentId,
    fk_group_id: parent.groupId,
    fk_outcome_id: parent.outcomeId,
    fk_output_id: parent.outputId,
    description: normalized.description,
    start_date: normalized.startDate,
    end_date: normalized.endDate,
    progress_type: 1,
    target: 0,
    activity_type: normalized.activityType,
    status: 1,
    added_by: parseId(context.adminId, "Admin"),
    added_date: now,
  });

  for (const departmentId of dependencyIds) {
    const dependencyId = await nextLegacyId(
      models.ActivityDependency,
      "id",
      "activityDependencyId"
    );
    await models.ActivityDependency.create({
      id: dependencyId,
      fk_activity_id: activityId,
      fk_department_id: departmentId,
      added_by: parseId(context.adminId, "Admin"),
      added_date: now,
      status: 0,
    });
  }

  return record;
}

export async function updateActivity(
  idInput,
  input = {},
  context = {},
  ipAddress = "",
  models = LEGACY_MODELS
) {
  const activityId = parseId(idInput, "Activity ID");
  const match = { activity_id: activityId };
  if (DEPARTMENT_ROLES.has(Number(context.roleId))) {
    match.added_by = parseId(context.adminId, "Admin");
  }
  const current = await models.Activity.findOne(match).lean();
  if (!current) throw failure("Activity record not found.", 404);

  const normalized = normalizeActivityInput(input, { editing: true });
  const dependencies = await getDependencies(activityId, models);
  const dependenciesLocked = dependencies.some((item) => Number(item.status) > 0);
  const mapping = await models.ActivityOutputDepartment.findOne({
    fk_output_id: current.fk_output_id,
    fk_dept_id: current.fk_department,
  }).lean();
  const updateDependencies =
    !dependenciesLocked &&
    Boolean(mapping && mapping.fk_activity_id === null) &&
    Array.isArray(normalized.dependencyIds) &&
    normalized.dependencyIds.length > 0;
  const normalizedDependencies = updateDependencies
    ? await normalizeDependencies(
        normalized.dependencyIds,
        current.fk_department,
        context,
        mapping,
        models
      )
    : [];

  const now = new Date();
  const updated = await models.Activity.updateOne(
    { activity_id: activityId },
    {
      $set: {
        description: normalized.description,
        start_date: normalized.startDate,
        end_date: normalized.endDate,
        activity_type: normalized.activityType,
        status: normalized.status,
        progress_type: 1,
        target: 0,
        edit_by: parseId(context.adminId, "Admin"),
        edit_date: now,
      },
    }
  );
  if (!updated.matchedCount) throw failure("Activity record not found.", 404);
  await appendActivityLog(current, dependencies, 1, context, ipAddress, models);

  if (updateDependencies) {
    await models.ActivityDependency.deleteMany({ fk_activity_id: activityId });
    for (const departmentId of normalizedDependencies) {
      const dependencyId = await nextLegacyId(
        models.ActivityDependency,
        "id",
        "activityDependencyId"
      );
      await models.ActivityDependency.create({
        id: dependencyId,
        fk_activity_id: activityId,
        fk_department_id: departmentId,
        status: 0,
        edit_by: parseId(context.adminId, "Admin"),
        edit_date: now,
      });
    }
  }

  return models.Activity.findOne({ activity_id: activityId }).lean();
}

export async function deleteActivity(
  idInput,
  context = {},
  ipAddress = "",
  models = LEGACY_MODELS
) {
  const activityId = parseId(idInput, "Activity ID");
  const match = { activity_id: activityId };
  if (DEPARTMENT_ROLES.has(Number(context.roleId))) {
    match.added_by = parseId(context.adminId, "Admin");
  }
  const activity = await models.Activity.findOne(match).lean();
  if (!activity) throw failure("Activity record not found.", 404);

  const dependencies = await getDependencies(activityId, models);
  if (dependencies.some((item) => Number(item.status) > 0)) {
    throw failure(
      "Dependency accepted or rejected by another department; this activity cannot be deleted.",
      409
    );
  }

  const [progressCount, historyCount] = await Promise.all([
    models.ActivityProgress.countDocuments({ fk_activity_id: activityId }),
    models.ActivityProgressHistory.countDocuments({ fk_activity_id: activityId }),
  ]);
  if (progressCount || historyCount) {
    throw failure(
      "This activity has progress records and cannot be deleted.",
      409
    );
  }

  await appendActivityLog(activity, dependencies, 2, context, ipAddress, models);
  const deleted = await models.Activity.deleteOne({ activity_id: activityId });
  if (!deleted.deletedCount) {
    throw failure("Unable to delete the Activity record.", 500);
  }
  await models.ActivityDependency.deleteMany({ fk_activity_id: activityId });
  return { activity_id: activityId };
}

export async function getActivityBudget(outputIdInput, departmentIdInput, context = {}, models = LEGACY_MODELS) {
  if (Number(context.roleId) !== 4) {
    throw failure("Only the assigned department can set the extra-budget response.", 403);
  }
  const outputId = parseId(outputIdInput, "Output");
  const departmentId = parseId(departmentIdInput, "Department");
  if (roleDepartmentId(context) !== departmentId) {
    throw failure("You can only view your department's budget response.", 403);
  }
  const mapping = await models.ActivityOutputDepartment.findOne({
    fk_output_id: outputId,
    fk_dept_id: departmentId,
  }).lean();
  if (!mapping) throw failure("Output is not assigned to this department.", 404);

  return models.ActivityOutputBudget.findOne({
    fk_output_id: outputId,
    fk_dept_id: departmentId,
  }).lean();
}

export async function createActivityBudget(input = {}, context = {}, models = LEGACY_MODELS) {
  if (Number(context.roleId) !== 4) {
    throw failure("Only the assigned department can set the extra-budget response.", 403);
  }
  const outputId = parseId(input.outputId ?? input.outputid, "Output");
  const departmentId = parseId(
    input.departmentId ?? input.deptid,
    "Department"
  );
  const required = Number(input.isBudgetRequired ?? input.isrequired);
  if (![1, 2].includes(required)) {
    throw failure("Select whether extra budget is required.");
  }
  if (roleDepartmentId(context) !== departmentId) {
    throw failure("You can only set your department's budget response.", 403);
  }

  const mapping = await models.ActivityOutputDepartment.findOne({
    fk_output_id: outputId,
    fk_dept_id: departmentId,
  }).lean();
  if (!mapping) throw failure("Output is not assigned to this department.", 404);

  const existing = await models.ActivityOutputBudget.findOne({
    fk_output_id: outputId,
    fk_dept_id: departmentId,
  }).lean();
  if (existing) throw failure("Budget Already Added!", 409);

  const id = await nextLegacyId(
    models.ActivityOutputBudget,
    "id",
    "activityOutputBudgetId"
  );
  return models.ActivityOutputBudget.create({
    id,
    fk_output_id: outputId,
    fk_dept_id: departmentId,
    is_budget_required: required,
    status: 1,
    added_by: parseId(context.adminId, "Admin"),
    added_date: new Date(),
  });
}

export function getActivityTypeLabel(activityType) {
  return ({
    1: "Short Term (Till 29 Feb)",
    2: "Medium Term (Upto one year)",
    3: "Long Term (Upto 3 year)",
    4: "Continuous",
  })[Number(activityType)] || "Unknown";
}

export function getBudgetLabel(value) {
  if (Number(value) === 1) return "Yes";
  if (Number(value) === 2) return "No";
  return "Yet to enter";
}
