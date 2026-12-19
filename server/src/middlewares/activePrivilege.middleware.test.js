import assert from "node:assert/strict";
import test from "node:test";

import Admin from "../modules/admin/admin.model.js";
import Menu from "../modules/menu/menu.model.js";
import PrivilegeAssignment from "../modules/privilegeAssignment/privilegeAssignment.model.js";
import Role from "../modules/role/role.model.js";
import activePrivilegeMiddleware from "./activePrivilege.middleware.js";

test("revoked role grants clear the session and fall back to the primary role", async () => {
  const originalAdminFindOne = Admin.findOne;
  const originalAssignmentFindOne = PrivilegeAssignment.findOne;
  const originalRoleFindOne = Role.findOne;
  const originalMenuFind = Menu.find;
  const assignment = {
    id: 19,
    fk_admin_id: 90,
    fk_upm_id: 1,
    status: 1,
    is_delete: 0,
    from_date: new Date("2020-01-01T00:00:00.000Z"),
    to_date: new Date("2030-01-01T00:00:00.000Z"),
    added_by: 1,
    is_default: 0,
  };
  const request = {
    user: { admin_id: 90 },
    session: {
      active_assignment_id: 19,
      save(callback) {
        callback(null);
      },
    },
  };
  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  let nextCalled = false;

  Admin.findOne = (filter) => ({
    select() {
      return this;
    },
    async lean() {
      return Number(filter.admin_id) === 1
        ? { admin_id: 1, admin_upm_id: 1 }
        : {
            admin_id: 90,
            admin_upm_id: 4,
            admin_status: 1,
          };
    },
  });
  PrivilegeAssignment.findOne = () => ({
    async lean() {
      return assignment;
    },
  });
  Role.findOne = (filter) => ({
    async lean() {
      return { id: Number(filter.id), upm_range: "" };
    },
  });
  Menu.find = () => {
    throw new Error("No menus should be queried for an empty role range.");
  };

  try {
    await activePrivilegeMiddleware(
      request,
      response,
      () => {
        nextCalled = true;
      }
    );

    assert.equal(nextCalled, true);
    assert.equal(response.statusCode, null);
    assert.equal(request.session.active_assignment_id, null);
    assert.equal(request.activePrivilege.role_id, 4);
    assert.equal(request.activePrivilege.primary_role_id, 4);
    assert.equal(request.activePrivilege.source, "primary_role");
  } finally {
    Admin.findOne = originalAdminFindOne;
    PrivilegeAssignment.findOne = originalAssignmentFindOne;
    Role.findOne = originalRoleFindOne;
    Menu.find = originalMenuFind;
  }
});
