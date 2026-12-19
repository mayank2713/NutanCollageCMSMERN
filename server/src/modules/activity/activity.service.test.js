import assert from "node:assert/strict";
import test from "node:test";
import Counter from "../menu/counter.model.js";
import {
  buildActivityListPipeline,
  buildOverviewPipeline,
  createActivity,
  createActivityBudget,
  deleteActivity,
  getActivityRecord,
  updateActivity,
} from "./activity.service.js";
import { requireActivityAccess } from "./activity.controller.js";
import {
  Activity,
  ActivityDependency,
  ActivityLog,
  ActivityProgress,
  ActivityProgressHistory,
} from "./activity.model.js";

function query(value) {
  return {
    sort() { return this; },
    select() { return this; },
    lean: async () => value,
  };
}

function responseMock() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function stubCounter() {
  const originalUpdateOne = Counter.updateOne;
  const originalFindOneAndUpdate = Counter.findOneAndUpdate;
  const sequence = new Map();
  Counter.updateOne = async (filter, update) => {
    const key = filter._id;
    sequence.set(key, Math.max(sequence.get(key) || 0, update.$max.sequence_value));
    return { acknowledged: true };
  };
  Counter.findOneAndUpdate = (filter) => ({
    lean: async () => {
      const value = (sequence.get(filter._id) || 0) + 1;
      sequence.set(filter._id, value);
      return { sequence_value: value };
    },
  });
  return () => {
    Counter.updateOne = originalUpdateOne;
    Counter.findOneAndUpdate = originalFindOneAndUpdate;
  };
}

test("activity and progress models retain their separate legacy SQL columns", () => {
  assert.equal(Activity.collection.name, "tbl_activity");
  assert.equal(Activity.schema.path("activity_id").instance, "Number");
  assert.equal(Activity.schema.path("fk_department").instance, "Number");
  assert.equal(Activity.schema.path("description").instance, "String");
  assert.equal(Activity.schema.path("activity_type").instance, "Number");
  assert.equal(ActivityDependency.collection.name, "tbl_activity_dependency");
  assert.equal(ActivityLog.collection.name, "tbl_activity_log");

  assert.equal(ActivityProgress.collection.name, "tbl_activity_progress");
  assert.equal(ActivityProgress.schema.path("percentage_of_completion").instance, "Number");
  assert.equal(ActivityProgress.schema.path("evidence_document_of_work_if_any").instance, "String");
  assert.equal(ActivityProgressHistory.collection.name, "tbl_activity_progress_history");
  assert.equal(ActivityProgressHistory.schema.path("remote_address").instance, "String");
});

test("overview pipeline keeps source filters, department scoping, ordering and 100-row pages", () => {
  const pipeline = buildOverviewPipeline(
    {
      page: 2,
      groupId: "7",
      outcomeId: "12",
      departmentId: "8",
      mapped: "0",
      activityCreated: "2",
      status: "0",
    },
    { roleId: 1 }
  );
  const match = pipeline.find((stage) => stage.$match?.["department.department_status"]);
  assert.equal(match.$match.status, 0);
  assert.equal(match.$match["output.status"], undefined);
  assert.equal(match.$match.fk_group_id, 7);
  assert.equal(match.$match.fk_outcome_id, 12);
  assert.equal(match.$match["mapping.fk_dept_id"], 8);
  assert.equal(match.$match["mapping.fk_activity_id"], null);
  assert.equal(match.$match.activity_count, 0);
  assert.deepEqual(pipeline.at(-2), { $sort: { output_id: -1, fk_department: 1 } });
  assert.deepEqual(pipeline.at(-1).$facet.records, [{ $skip: 100 }, { $limit: 100 }]);
});

test("overview defaults to active output status on the root output document", () => {
  const pipeline = buildOverviewPipeline({}, { roleId: 1 });
  const match = pipeline.find((stage) => stage.$match?.["department.department_status"]);
  assert.equal(match.$match.status, 1);
  assert.equal(match.$match["output.status"], undefined);
});

test("department roles cannot request another department in the overview", () => {
  assert.throws(
    () => buildOverviewPipeline(
      { departmentId: "9" },
      { roleId: 4, departmentId: 8 }
    ),
    (error) => error.statusCode === 403
  );
});

test("activity list scopes department-role records to their creator and searches output titles", () => {
  const pipeline = buildActivityListPipeline(
    { outputId: "4", departmentId: "8", search: "bridge", page: 2 },
    { roleId: 5, adminId: 21, departmentId: 8 }
  );
  assert.deepEqual(pipeline[0].$match, {
    added_by: 21,
    fk_output_id: 4,
    fk_department: 8,
  });
  assert.equal(pipeline[2].$match["searchOutput.output"].$regex, "bridge");
  assert.deepEqual(pipeline.at(-1).$facet.records, [{ $skip: 10 }, { $limit: 10 }]);
});

test("activity creation rejects short descriptions before touching database models", async () => {
  await assert.rejects(
    createActivity(
      {
        description: "too short",
        activityType: 1,
        startDate: "2025-01-01",
        endDate: "2025-01-02",
      },
      { adminId: 2, roleId: 1 },
      "",
      {}
    ),
    /between 10 and 1000 characters/
  );
});

test("activity creation preserves selected legacy output and department relationships", async () => {
  const restoreCounter = stubCounter();
  const created = [];
  const dependencies = [];

  const models = {
    Activity: {
      findOne: () => query({ activity_id: 50 }),
      create: async (record) => {
        created.push(record);
        return record;
      },
    },
    ActivityOutput: {
      findOne: () => query({ output_id: 4, fk_group_id: 7, fk_outcome_id: 12, status: 1 }),
    },
    ActivityOutcome: {
      findOne: () => query({ outcome_id: 12, fk_group_id: 7 }),
    },
    ActivityOutputDepartment: {
      findOne: () => query({ fk_output_id: 4, fk_dept_id: 8, fk_activity_id: null }),
    },
    Department: {
      findOne: () => query({ department_id: 8, department_status: 1, is_delete: 0 }),
      find: () => ({
        select() { return this; },
        lean: async () => [{ department_id: 9 }],
      }),
    },
    ActivityDependency: {
      findOne: () => query({ id: 4 }),
      create: async (record) => {
        dependencies.push(record);
        return record;
      },
    },
  };

  try {
    const result = await createActivity(
      {
        outputId: 4,
        groupId: 7,
        outcomeId: 12,
        departmentId: 8,
        description: "Create a community water access plan",
        activityType: 2,
        startDate: "2025-01-01",
        endDate: "2025-02-01",
        dependencyIds: [9],
      },
      { adminId: 2, roleId: 1 },
      "",
      models
    );
    assert.equal(result.activity_id, 51);
    assert.equal(result.fk_group_id, 7);
    assert.equal(result.fk_outcome_id, 12);
    assert.equal(result.fk_output_id, 4);
    assert.equal(result.fk_department, 8);
    assert.equal(result.progress_type, 1);
    assert.equal(result.target, 0);
    assert.equal(created.length, 1);
    assert.deepEqual(dependencies.map((item) => item.fk_department_id), [9]);
    assert.equal(dependencies[0].fk_activity_id, 51);
    assert.equal(dependencies[0].status, 0);
  } finally {
    restoreCounter();
  }
});

test("activity detail rejects invalid legacy IDs", async () => {
  await assert.rejects(
    getActivityRecord("not-a-number", { roleId: 1, adminId: 1 }, {}),
    (error) => error.statusCode === 400 && /positive integer/.test(error.message)
  );
});

test("activity update preserves relationships and logs the prior snapshot", async () => {
  const restoreCounter = stubCounter();
  const previous = {
    activity_id: 9,
    fk_department: 8,
    fk_group_id: 7,
    fk_outcome_id: 12,
    fk_output_id: 4,
    description: "Original water access activity description",
    start_date: new Date("2025-01-01T00:00:00.000Z"),
    end_date: new Date("2025-02-01T00:00:00.000Z"),
    activity_type: 2,
    status: 1,
    added_by: 2,
  };
  let updatedRecord = { ...previous };
  let loggedRecord;
  const models = {
    Activity: {
      findOne: () => query(previous),
      updateOne: async (_filter, update) => {
        updatedRecord = { ...updatedRecord, ...update.$set };
        return { matchedCount: 1 };
      },
    },
    ActivityDependency: {
      find: () => ({
        sort() { return this; },
        lean: async () => [],
      }),
    },
    ActivityOutputDepartment: {
      findOne: () => query({ fk_output_id: 4, fk_dept_id: 8, fk_activity_id: null }),
    },
    ActivityLog: {
      findOne: () => query({ id: 2 }),
      create: async (record) => {
        loggedRecord = record;
      },
    },
  };

  models.Activity.findOne = (filter) => query(
    filter && filter.activity_id ? updatedRecord : previous
  );
  try {
    const result = await updateActivity(
      9,
      {
        description: "Updated water access activity description",
        activityType: 3,
        startDate: "2025-03-01",
        endDate: "2025-04-01",
        status: 0,
        dependencyIds: [],
      },
      { adminId: 2, roleId: 1 },
      "127.0.0.1",
      models
    );
    assert.equal(result.fk_department, 8);
    assert.equal(result.fk_group_id, 7);
    assert.equal(result.fk_outcome_id, 12);
    assert.equal(result.fk_output_id, 4);
    assert.equal(result.description, "Updated water access activity description");
    assert.equal(result.status, 0);
    assert.equal(loggedRecord.description, "Original water access activity description");
    assert.equal(loggedRecord.log_type, 1);
    assert.equal(loggedRecord.fk_activity_id, 9);
  } finally {
    restoreCounter();
  }
});

test("activity deletion is blocked when a dependency has been accepted or rejected", async () => {
  let deleted = false;
  const models = {
    Activity: {
      findOne: () => query({ activity_id: 9, added_by: 2 }),
      deleteOne: async () => {
        deleted = true;
      },
    },
    ActivityDependency: {
      find: () => ({
        sort() { return this; },
        lean: async () => [{ fk_department_id: 5, status: 1 }],
      }),
    },
  };
  await assert.rejects(
    deleteActivity(9, { adminId: 2, roleId: 4, departmentId: 8 }, "", models),
    (error) => error.statusCode === 409 && /cannot be deleted/.test(error.message)
  );
  assert.equal(deleted, false);
});

test("activity deletion preserves progress records instead of orphaning them", async () => {
  let deleted = false;
  const models = {
    Activity: {
      findOne: () => query({ activity_id: 9, added_by: 2 }),
      deleteOne: async () => {
        deleted = true;
      },
    },
    ActivityDependency: {
      find: () => ({
        sort() { return this; },
        lean: async () => [],
      }),
    },
    ActivityProgress: { countDocuments: async () => 1 },
    ActivityProgressHistory: { countDocuments: async () => 0 },
  };
  await assert.rejects(
    deleteActivity(9, { adminId: 2, roleId: 1 }, "", models),
    (error) => error.statusCode === 409 && /progress records/.test(error.message)
  );
  assert.equal(deleted, false);
});

test("activity deletion writes a historical snapshot before the hard delete", async () => {
  const restoreCounter = stubCounter();
  const activity = {
    activity_id: 9,
    fk_department: 8,
    fk_group_id: 7,
    fk_outcome_id: 12,
    fk_output_id: 4,
    description: "Activity planned for a community water access program",
    added_by: 2,
  };
  let log;
  let deleted = false;
  let dependenciesRemoved = false;
  const models = {
    Activity: {
      findOne: () => query(activity),
      deleteOne: async () => {
        deleted = true;
        return { deletedCount: 1 };
      },
    },
    ActivityDependency: {
      find: () => ({
        sort() { return this; },
        lean: async () => [{ fk_department_id: 9, status: 0 }],
      }),
      deleteMany: async () => {
        dependenciesRemoved = true;
      },
    },
    ActivityProgress: { countDocuments: async () => 0 },
    ActivityProgressHistory: { countDocuments: async () => 0 },
    ActivityLog: {
      findOne: () => query({ id: 2 }),
      create: async (record) => {
        log = record;
      },
    },
  };

  try {
    await deleteActivity(9, { adminId: 2, roleId: 1 }, "127.0.0.1", models);
    assert.equal(log.log_type, 2);
    assert.equal(log.activity_dependency, "9");
    assert.equal(log.fk_activity_id, 9);
    assert.equal(deleted, true);
    assert.equal(dependenciesRemoved, true);
  } finally {
    restoreCounter();
  }
});

test("budget response is insert-once for the assigned department", async () => {
  let inserted = false;
  const models = {
    ActivityOutputDepartment: {
      findOne: () => query({ fk_output_id: 4, fk_dept_id: 8 }),
    },
    ActivityOutputBudget: {
      findOne: () => query({ id: 3, is_budget_required: 1 }),
      create: async () => {
        inserted = true;
      },
    },
  };
  await assert.rejects(
    createActivityBudget(
      { outputId: 4, departmentId: 8, isBudgetRequired: 2 },
      { adminId: 2, roleId: 4, departmentId: 8 },
      models
    ),
    (error) => error.statusCode === 409 && /Already Added/.test(error.message)
  );
  assert.equal(inserted, false);
});

test("Manage Activity routes require menu 301 from the active privilege", () => {
  const denied = responseMock();
  requireActivityAccess({ activePrivilege: { menu_ids: [12] } }, denied, () => {
    assert.fail("unauthorized request should not continue");
  });
  assert.equal(denied.statusCode, 403);

  let allowed = false;
  requireActivityAccess({ activePrivilege: { menu_ids: ["301"] } }, responseMock(), () => {
    allowed = true;
  });
  assert.equal(allowed, true);
});
