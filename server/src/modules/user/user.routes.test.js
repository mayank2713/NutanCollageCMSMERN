import test from "node:test";
import assert from "node:assert/strict";
import {
  requireUserCreationAccess,
  requireUserManagementAccess,
} from "./user.routes.js";

function responseMock() {
  return {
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
}

test("allows Super Admin to create users", () => {
  const res = responseMock();
  let nextCalled = false;

  requireUserCreationAccess(
    {
      activePrivilege: {
        role_id: 3,
        primary_role_id: 1,
        menu_ids: [],
      },
    },
    res,
    () => {
      nextCalled = true;
    }
  );

  assert.equal(nextCalled, true);
});

test("allows Administrator with the existing User Management menu permission", () => {
  const res = responseMock();
  let nextCalled = false;

  requireUserCreationAccess(
    { activePrivilege: { role_id: 2, menu_ids: [4] } },
    res,
    () => {
      nextCalled = true;
    }
  );

  assert.equal(nextCalled, true);
});

test("rejects Administrators without User Management permission and other roles", () => {
  for (const activePrivilege of [
    { role_id: 2, menu_ids: [] },
    { role_id: 3, menu_ids: [4] },
  ]) {
    const res = responseMock();
    let nextCalled = false;

    requireUserCreationAccess(
      { activePrivilege },
      res,
      () => {
        nextCalled = true;
      }
    );

    assert.equal(res.statusCode, 403);
    assert.equal(nextCalled, false);
  }
});

test("the User Management access guard protects read-only routes too", () => {
  const res = responseMock();
  let nextCalled = false;

  requireUserManagementAccess(
    {
      activePrivilege: {
        role_id: 2,
        primary_role_id: 2,
        menu_ids: [],
      },
    },
    res,
    () => {
      nextCalled = true;
    }
  );

  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});
