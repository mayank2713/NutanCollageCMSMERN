import assert from "node:assert/strict";
import test from "node:test";

import Role from "./role.model.js";
import { listRoles } from "./role.controller.js";

test("Super Admin role listing uses the primary role after an assignment switch", async () => {
  const originalFind = Role.find;
  const roles = [
    { id: 1, upm_name: "Super Admin" },
    { id: 2, upm_name: "Administrator" },
    { id: 3, upm_name: "Publisher" },
  ];
  let responseBody;
  const query = {
    sort() {
      return this;
    },
    async lean() {
      return roles;
    },
  };

  Role.find = () => query;

  try {
    const response = {
      status(code) {
        assert.equal(code, 200);
        return this;
      },
      json(body) {
        responseBody = body;
        return this;
      },
    };

    await listRoles(
      {
        activePrivilege: {
          role_id: 3,
          primary_role_id: 1,
        },
      },
      response
    );

    assert.deepEqual(responseBody.data, roles);
  } finally {
    Role.find = originalFind;
  }
});
