import assert from "node:assert/strict";
import test from "node:test";

import Admin from "../admin/admin.model.js";
import PrivilegeAssignment from "../privilegeAssignment/privilegeAssignment.model.js";
import Role from "../role/role.model.js";
import { createMapping, setDefaultMapping } from "./userRoleMapping.service.js";

test("Super Admin cannot create a mapping for role 1", async () => {
  await assert.rejects(
    createMapping({
      payload: {
        user_id: 90,
        role_id: 1,
      },
      actorId: 1,
      currentRoleId: 1,
    }),
    /not authorized to assign this role/
  );
});

test("Super Admin cannot create a mapping for a target outside its scope", async () => {
  const originalAdminFindOne = Admin.findOne;
  const originalRoleFindOne = Role.findOne;
  let roleLookupCalled = false;

  Admin.findOne = () => ({
    select() {
      return this;
    },
    async lean() {
      return {
        admin_id: 90,
        admin_upm_id: 4,
        admin_status: 1,
      };
    },
  });
  Role.findOne = () => {
    roleLookupCalled = true;
    throw new Error("Role lookup should not be reached.");
  };

  try {
    await assert.rejects(
      createMapping({
        payload: {
          user_id: 90,
          role_id: 2,
        },
        actorId: 1,
        currentRoleId: 1,
      }),
      /not authorized to manage this user/
    );
    assert.equal(roleLookupCalled, false);
  } finally {
    Admin.findOne = originalAdminFindOne;
    Role.findOne = originalRoleFindOne;
  }
});

test("setting a default mapping does not rewrite the user's primary role", async () => {
  const originalAdminFindOne = Admin.findOne;
  const originalAdminUpdateOne = Admin.updateOne;
  const originalPrivilegeFindOne = PrivilegeAssignment.findOne;
  const originalPrivilegeUpdateMany =
    PrivilegeAssignment.updateMany;
  const originalRoleFindOne = Role.findOne;
  const now = new Date();
  const record = {
    id: 12,
    fk_admin_id: 33,
    fk_upm_id: 3,
    added_by: 1,
    status: 1,
    is_delete: 0,
    is_default: 0,
    from_date: new Date(now.getTime() - 60_000),
    to_date: new Date(now.getTime() + 60_000),
    async save() {},
    toObject() {
      return { id: this.id, is_default: this.is_default };
    },
  };
  let adminUpdateCalled = false;
  let resetFilter;

  Admin.findOne = (filter) => ({
    select() {
      return this;
    },
    async lean() {
      return Number(filter.admin_id) === 1
        ? { admin_id: 1, admin_upm_id: 1 }
        : {
            admin_id: 33,
            admin_upm_id: 3,
            admin_status: 1,
          };
    },
  });
  Admin.updateOne = async () => {
    adminUpdateCalled = true;
  };
  PrivilegeAssignment.findOne = async () => record;
  PrivilegeAssignment.updateMany = async (filter) => {
    resetFilter = filter;
  };
  Role.findOne = () => ({
    async lean() {
      return { id: 3, isdelete: 0 };
    },
  });

  try {
    const updated = await setDefaultMapping({
      id: 12,
      actorId: 1,
      currentRoleId: 1,
    });

    assert.deepEqual(updated, { id: 12, is_default: 1 });
    assert.deepEqual(resetFilter, {
      fk_admin_id: 33,
      is_delete: 0,
      id: { $ne: 12 },
    });
    assert.equal(adminUpdateCalled, false);
  } finally {
    Admin.findOne = originalAdminFindOne;
    Admin.updateOne = originalAdminUpdateOne;
    PrivilegeAssignment.findOne = originalPrivilegeFindOne;
    PrivilegeAssignment.updateMany = originalPrivilegeUpdateMany;
    Role.findOne = originalRoleFindOne;
  }
});
