import test from "node:test";
import assert from "node:assert/strict";
import Designation from "./designation.model.js";
import Department from "./department.model.js";
import Role from "../role/role.model.js";
import Admin from "../admin/admin.model.js";
import Counter from "../menu/counter.model.js";
import {
  createMasterDesignation,
  getDepartmentsForUserCreation,
  getDesignationsByRole,
  getMasterDesignationById,
  listMasterDesignations,
  updateMasterDesignation,
} from "./adminMapping.service.js";
import {
  listDepartmentsForUserCreation,
  listDesignationsByRole,
} from "./adminMapping.controller.js";

function query(value) {
  return {
    sort() { return this; },
    select() { return this; },
    lean: async () => value,
  };
}

test("master designation list separates admin master records from contact designations", async () => {
  const originalDesignationFind = Designation.find;
  const originalDesignationFindOne = Designation.findOne;
  const originalDesignationCount = Designation.countDocuments;
  const originalRoleFind = Role.find;
  const originalAdminFind = Admin.find;

  Designation.find = () => query([{
    designation_id: 1,
    upm_id: 1,
    designation_name: "Nodal Officer",
    designation_status: 1,
    added_by: 1,
  }]);
  Designation.countDocuments = async () => 1;
  Role.find = () => query([{ id: 1, upm_name: "SUPER ADMIN", isdelete: 0 }]);
  Admin.find = () => query([{ admin_id: 1, admin_fname: "Keshav", admin_lname: "Raghuvanshi" }]);

  try {
    const result = await listMasterDesignations({
      currentRoleId: 1,
      page: 1,
      limit: 10,
    });
    assert.equal(result.records[0].designation_id, 1);
    assert.equal(result.records[0].role_name, "SUPER ADMIN");
    assert.equal(result.records[0].designation_name, "Nodal Officer");
  } finally {
    Designation.find = originalDesignationFind;
    Designation.countDocuments = originalDesignationCount;
    Role.find = originalRoleFind;
    Admin.find = originalAdminFind;
  }
});

test("master designation get-by-id preserves the role relationship", async () => {
  const originalDesignationFindOne = Designation.findOne;
  const originalRoleFindOne = Role.findOne;
  Designation.findOne = () => query({
    designation_id: 7,
    upm_id: 1,
    designation_name: "testt",
    designation_status: 1,
  });
  Role.findOne = () => query({
    id: 1,
    upm_name: "SUPER ADMIN",
    isdelete: 0,
  });

  try {
    const record = await getMasterDesignationById({
      currentRoleId: 1,
      designationId: 7,
    });
    assert.equal(record.designation_id, 7);
    assert.equal(record.upm_id, 1);
    assert.equal(record.role_name, "SUPER ADMIN");
  } finally {
    Designation.findOne = originalDesignationFindOne;
    Role.findOne = originalRoleFindOne;
  }
});

test("master designation create validates role and rejects whitespace-normalized duplicates", async () => {
  const originalDesignationFind = Designation.find;
  const originalDesignationFindOne = Designation.findOne;
  const originalRoleFindOne = Role.findOne;
  const originalCounterUpdate = Counter.updateOne;
  const originalCounterFindOneAndUpdate = Counter.findOneAndUpdate;
  const originalCreate = Designation.create;

  Role.findOne = () => query({ id: 1, upm_name: "SUPER ADMIN", isdelete: 0 });
  Designation.find = () => query([{ designation_name: "Nodal Officer" }]);

  try {
    await assert.rejects(
      createMasterDesignation({
        currentRoleId: 1,
        roleId: 1,
        designation: "Nodal  Officer",
        status: 1,
        adminId: 1,
      }),
      /DESIGNATION_DUPLICATE|already exists/
    );

    Designation.find = () => query([]);
    Designation.findOne = () => query({ designation_id: 7 });
    Counter.updateOne = async () => ({ acknowledged: true });
    Counter.findOneAndUpdate = (_filter, update) =>
      query({ sequence_value: update.$inc ? 8 : 8 });
    Designation.create = async (document) => document;
    const created = await createMasterDesignation({
      currentRoleId: 1,
      roleId: 2,
      designation: "Nodal Manager",
      status: 1,
      adminId: 1,
    });
    assert.equal(created.upm_id, 2);
    assert.equal(created.designation_name, "Nodal Manager");
  } finally {
    Designation.find = originalDesignationFind;
    Designation.findOne = originalDesignationFindOne;
    Role.findOne = originalRoleFindOne;
    Counter.updateOne = originalCounterUpdate;
    Counter.findOneAndUpdate = originalCounterFindOneAndUpdate;
    Designation.create = originalCreate;
  }
});

test("master designation update changes status and role without touching contact designation records", async () => {
  const originalDesignationFindOne = Designation.findOne;
  const originalDesignationFind = Designation.find;
  const originalRoleFindOne = Role.findOne;
  let saved = false;

  const record = {
    designation_id: 7,
    upm_id: 1,
    designation_name: "testt",
    designation_name_h: null,
    designation_status: 1,
    save: async () => { saved = true; },
    toObject: () => ({
      designation_id: 7,
      upm_id: 2,
      designation_name: "Test Manager",
      designation_status: 0,
    }),
  };
  Designation.findOne = () => record;
  Designation.find = () => query([]);
  Role.findOne = () => query({ id: 2, upm_name: "ADMINISTRATOR", isdelete: 0 });

  try {
    const updated = await updateMasterDesignation({
      currentRoleId: 1,
      designationId: 7,
      roleId: 2,
      designation: "Test Manager",
      status: 0,
      adminId: 1,
    });
    assert.equal(saved, true);
    assert.equal(record.upm_id, 2);
    assert.equal(record.designation_status, 0);
    assert.equal(updated.designation_status, 0);
  } finally {
    Designation.findOne = originalDesignationFindOne;
    Designation.find = originalDesignationFind;
    Role.findOne = originalRoleFindOne;
  }
});

test("Super Admin and Administrator can retrieve active departments", async () => {
  const originalFind = Department.find;
  const activeDepartments = [{
    department_id: 9,
    department_name: "Test Department",
  }];
  Department.find = () => query(activeDepartments);

  try {
    for (const currentRoleId of [1, 2]) {
      assert.deepEqual(
        await getDepartmentsForUserCreation({ currentRoleId }),
        activeDepartments
      );
    }

    await assert.rejects(
      getDepartmentsForUserCreation({ currentRoleId: 3 }),
      /DEPARTMENT_ACCESS_DENIED/
    );
  } finally {
    Department.find = originalFind;
  }
});

test("Super Admin can load Department-role designations without changing role mapping policy", async () => {
  const originalRoleFindOne = Role.findOne;
  const originalDesignationFind = Designation.find;
  Role.findOne = () => query({
    id: 4,
    upm_name: "Department",
    isdelete: 0,
  });
  Designation.find = () => query([{
    designation_id: 11,
    upm_id: 4,
    designation_name: "Department Head",
    designation_status: 1,
  }]);

  try {
    const designations = await getDesignationsByRole({
      currentRoleId: 1,
      selectedRoleId: 4,
    });
    assert.equal(designations[0].upm_id, 4);
  } finally {
    Role.findOne = originalRoleFindOne;
    Designation.find = originalDesignationFind;
  }
});

test("CMS User receives designations for every active role, matching the original CMS", async () => {
  const originalRoleFindOne = Role.findOne;
  const originalRoleFind = Role.find;
  const originalDesignationFind = Designation.find;
  let designationFilter;

  Role.findOne = () => query({
    id: 3,
    upm_name: "CMS User",
    isdelete: 0,
  });
  Role.find = () => query([
    { id: 2 },
    { id: 3 },
    { id: 4 },
  ]);
  Designation.find = (filter) => {
    designationFilter = filter;
    return query([
      { designation_id: 11, upm_id: 2 },
      { designation_id: 12, upm_id: 4 },
    ]);
  };

  try {
    const designations = await getDesignationsByRole({
      currentRoleId: 1,
      selectedRoleId: 3,
    });

    assert.deepEqual(designationFilter, {
      designation_status: 1,
      upm_id: { $in: [2, 3, 4] },
    });
    assert.equal(designations.length, 2);
  } finally {
    Role.findOne = originalRoleFindOne;
    Role.find = originalRoleFind;
    Designation.find = originalDesignationFind;
  }
});

test("department and designation dropdowns require User Management access", async () => {
  const res = {
    statusCode: null,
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
  const req = {
    activePrivilege: {
      role_id: 2,
      primary_role_id: 2,
      menu_ids: [],
    },
  };

  await listDepartmentsForUserCreation(req, res);
  assert.equal(res.statusCode, 403);
  assert.match(res.body.message, /departments/);

  res.statusCode = null;
  res.body = null;
  await listDesignationsByRole(req, res);
  assert.equal(res.statusCode, 403);
  assert.match(res.body.message, /create users/);
});
