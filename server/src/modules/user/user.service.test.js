import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Admin from "../admin/admin.model.js";
import AdminDetail from "../adminMapping/adminDetail.model.js";
import Designation from "../adminMapping/designation.model.js";
import Counter from "../menu/counter.model.js";
import PrivilegeAssignment from "../privilegeAssignment/privilegeAssignment.model.js";
import Role from "../role/role.model.js";
import {
  createUser,
  getUserById,
  getUserHistory,
  getUserList,
  validateUserCreationPayload,
  validateUserDuplicates,
} from "./user.service.js";

const validPayload = {
  fname: "Asha",
  lname: "Sharma",
  username: "Asha.User",
  email: "asha@example.gov.in",
  mob: "9876543210",
  pid: 3,
  designation: 1,
  eid: "",
  temporaryPassword: "TempPass1!",
  confirmTemporaryPassword: "TempPass1!",
};

test("validates creator-provided temporary passwords with the existing password policy", () => {
  const result = validateUserCreationPayload(validPayload);

  assert.equal(result.username, "Asha.User");
  assert.equal(result.temporaryPassword, validPayload.temporaryPassword);
  assert.equal("confirmTemporaryPassword" in result, false);
});

test("requires a non-whitespace username of at most 100 characters", () => {
  for (const username of ["", "   ", "a".repeat(101), "two words"]) {
    assert.throws(
      () =>
        validateUserCreationPayload({
          ...validPayload,
          username,
        }),
      /Username is required/
    );
  }
});

test("rejects missing or invalid temporary passwords", () => {
  assert.throws(
    () =>
      validateUserCreationPayload({
        ...validPayload,
        temporaryPassword: "",
      }),
    /Password must be 6–20 characters/
  );

  assert.throws(
    () =>
      validateUserCreationPayload({
        ...validPayload,
        temporaryPassword: "weakpass",
        confirmTemporaryPassword: "weakpass",
      }),
    /Password must be 6–20 characters/
  );
});

test("rejects a mismatched temporary-password confirmation", () => {
  assert.throws(
    () =>
      validateUserCreationPayload({
        ...validPayload,
        confirmTemporaryPassword: "OtherPass2!",
      }),
    /do not match/
  );
});

test("duplicate validation keeps username, email, mobile and employee ID checks", async () => {
  const originalAdminFindOne = Admin.findOne;
  const originalAdminDetailFindOne = AdminDetail.findOne;

  const session = {};
  const noDuplicate = {
    session() {
      return this;
    },
    lean: async () => null,
  };

  try {
    for (const [field, expectedMessage] of [
      ["admin_username", /username is already registered/i],
      ["admin_email", /email address is already registered/i],
      ["admin_mobile", /mobile number is already registered/i],
    ]) {
      Admin.findOne = (filter) => ({
        ...noDuplicate,
        lean: async () =>
          Object.prototype.hasOwnProperty.call(filter, field)
            ? { admin_id: 17 }
            : null,
      });

      await assert.rejects(
        validateUserDuplicates({
          username: "asha.user",
          email: "asha@example.gov.in",
          mobile: "9876543210",
          employeeId: "EMP17",
          session,
        }),
        expectedMessage
      );
    }

    Admin.findOne = () => noDuplicate;
    AdminDetail.findOne = () => ({
      session() {
        return this;
      },
      lean: async () => ({ fk_admin_id: 17 }),
    });

    await assert.rejects(
      validateUserDuplicates({
        username: "asha.user",
        email: "asha@example.gov.in",
        mobile: "9876543210",
        employeeId: "EMP17",
        session,
      }),
      /employee ID is already registered/i
    );
  } finally {
    Admin.findOne = originalAdminFindOne;
    AdminDetail.findOne = originalAdminDetailFindOne;
  }
});

test("Department-role users require a valid department selection", () => {
  const departmentUser = validateUserCreationPayload({
    ...validPayload,
    pid: 4,
    department: 9,
  });
  assert.equal(departmentUser.departmentId, 9);

  assert.throws(
    () =>
      validateUserCreationPayload({
        ...validPayload,
        pid: 4,
      }),
    /select a department/
  );
});

test("rejects account creation by roles outside the existing creator roles", async () => {
  await assert.rejects(
    createUser({
      payload: validPayload,
      currentRoleId: 3,
      createdBy: 99,
    }),
    /not authorized to create users/
  );
});

test("rejects role assignments outside the creator's existing role scope", async () => {
  await assert.rejects(
    createUser({
      payload: { ...validPayload, pid: 6 },
      currentRoleId: 1,
      createdBy: 99,
    }),
    /not allowed to create a user with this role/
  );
});

test("allows another active user with an already-assigned non-SuperAdmin role", async () => {
  const originals = {
    startSession: mongoose.startSession,
    adminFindOne: Admin.findOne,
    adminCreate: Admin.create,
    roleFindOne: Role.findOne,
    designationFindOne: Designation.findOne,
    counterUpdateOne: Counter.updateOne,
    counterFindOneAndUpdate: Counter.findOneAndUpdate,
    assignmentFindOne: PrivilegeAssignment.findOne,
    assignmentCreate: PrivilegeAssignment.create,
  };
  const createdAdmins = [];
  const assignmentFilters = [];
  let sequence = 0;

  const query = (value) => ({
    session() {
      return this;
    },
    sort() {
      return this;
    },
    select() {
      return this;
    },
    lean: async () => value,
  });

  try {
    mongoose.startSession = async () => ({
      withTransaction: async (callback) => callback(),
      endSession: async () => {},
    });

    Admin.findOne = (filter) =>
      query(
        Object.keys(filter || {}).length === 0
          ? { admin_id: 100 }
          : null
      );
    Admin.create = async (documents) => {
      createdAdmins.push(...documents);
    };

    Role.findOne = (filter) =>
      query({ id: filter.id, isdelete: 0 });
    Designation.findOne = (filter) =>
      query({
        designation_id: filter.designation_id,
        upm_id: filter.upm_id,
        designation_status: 1,
      });

    Counter.updateOne = async () => ({ acknowledged: true });
    Counter.findOneAndUpdate = () =>
      query({ sequence_value: ++sequence });

    PrivilegeAssignment.findOne = (filter) => {
      assignmentFilters.push(filter);
      return query(
        Object.keys(filter || {}).length === 0
          ? { id: 20 }
          : { fk_admin_id: 9 }
      );
    };
    PrivilegeAssignment.create = async () => {};

    const created = await createUser({
      payload: validPayload,
      currentRoleId: 1,
      createdBy: 1,
    });

    assert.equal(created.admin_username, "Asha.User");
    assert.equal(createdAdmins[0].admin_username, "Asha.User");
    assert.equal(
      assignmentFilters.some((filter) => filter.fk_upm_id === 3),
      false
    );
  } finally {
    mongoose.startSession = originals.startSession;
    Admin.findOne = originals.adminFindOne;
    Admin.create = originals.adminCreate;
    Role.findOne = originals.roleFindOne;
    Designation.findOne = originals.designationFindOne;
    Counter.updateOne = originals.counterUpdateOne;
    Counter.findOneAndUpdate = originals.counterFindOneAndUpdate;
    PrivilegeAssignment.findOne = originals.assignmentFindOne;
    PrivilegeAssignment.create = originals.assignmentCreate;
  }
});

test("user listing applies role scope and escaped search across account fields", async () => {
  const originalAggregate = Admin.aggregate;
  let match;

  Admin.aggregate = async (pipeline) => {
    match = pipeline[0].$match;
    return [{ records: [], count: [] }];
  };

  try {
    await getUserList({
      currentRoleId: 1,
      roleId: 4,
      search: "asha+test",
    });

    assert.deepEqual(match.admin_upm_id, {
      $in: [1, 2, 3, 4],
      $eq: 4,
    });
    assert.equal(match.$or[3].admin_email.test("asha+test"), true);
    assert.equal(match.$or[3].admin_email.test("asha-test"), false);
    assert.equal(
      match.$or[5].$expr.$regexMatch.regex,
      "asha\\+test"
    );
  } finally {
    Admin.aggregate = originalAggregate;
  }
});

test("user listing rejects actors without a User Management role scope", async () => {
  await assert.rejects(
    getUserList({ currentRoleId: 3 }),
    /not authorized to manage users/
  );
});

test("user detail endpoint enforces target-role scope", async () => {
  const originalFindOne = Admin.findOne;
  Admin.findOne = () => ({
    lean: async () => ({
      admin_id: 42,
      admin_upm_id: 2,
    }),
  });

  try {
    await assert.rejects(
      getUserById({
        adminId: 42,
        currentRoleId: 2,
      }),
      /not authorized to manage this user/
    );
  } finally {
    Admin.findOne = originalFindOne;
  }
});

test("user history endpoint enforces target-role scope", async () => {
  const originalFindOne = Admin.findOne;
  Admin.findOne = () => ({
    select() {
      return this;
    },
    lean: async () => ({
      admin_id: 42,
      admin_upm_id: 2,
    }),
  });

  try {
    await assert.rejects(
      getUserHistory({
        adminId: 42,
        currentRoleId: 2,
      }),
      /not authorized to manage this user/
    );
  } finally {
    Admin.findOne = originalFindOne;
  }
});

test("defaults the first-login requirement off for existing account documents", () => {
  const legacyAdmin = new Admin({
    admin_id: 42,
    admin_username: "legacy-user",
  });

  assert.equal(legacyAdmin.must_change_password, false);
});
