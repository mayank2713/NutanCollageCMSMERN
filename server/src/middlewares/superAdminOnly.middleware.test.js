import assert from "node:assert/strict";
import test from "node:test";

import Role from "../modules/role/role.model.js";
import superAdminOnlyMiddleware from "./superAdminOnly.middleware.js";

test("Super Admin authority follows the primary role after switching", async () => {
  const originalFindOne = Role.findOne;
  let nextCalled = false;
  const response = {
    status() {
      return this;
    },
    json(body) {
      return body;
    },
  };
  let roleLookupCalled = false;

  Role.findOne = () => {
    roleLookupCalled = true;
    return {
      select() {
        return this;
      },
      async lean() {
        return { id: 1 };
      },
    };
  };

  try {
    await superAdminOnlyMiddleware(
      {
        activePrivilege: {
          role_id: 3,
          primary_role_id: 1,
        },
      },
      response,
      () => {
        nextCalled = true;
      }
    );

    assert.equal(nextCalled, true);
    assert.equal(roleLookupCalled, true);
  } finally {
    Role.findOne = originalFindOne;
  }
});

test("an ordinary account cannot gain Super Admin access by switching roles", async () => {
  const originalFindOne = Role.findOne;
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
  let roleLookupCalled = false;

  Role.findOne = () => {
    roleLookupCalled = true;
    throw new Error("Role lookup should not be reached.");
  };

  try {
    superAdminOnlyMiddleware(
      {
        activePrivilege: {
          role_id: 1,
          primary_role_id: 4,
        },
      },
      response,
      () => {
        nextCalled = true;
      }
    );

    assert.equal(response.statusCode, 403);
    assert.equal(nextCalled, false);
    assert.equal(roleLookupCalled, false);
  } finally {
    Role.findOne = originalFindOne;
  }
});
