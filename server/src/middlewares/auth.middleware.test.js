import test from "node:test";
import assert from "node:assert/strict";
import Admin from "../modules/admin/admin.model.js";
import authMiddleware from "./auth.middleware.js";

function createRequest({
  mustChangePassword,
  method = "GET",
  baseUrl = "/api/users",
  path = "/",
}) {
  return {
    method,
    baseUrl,
    path,
    session: {
      authenticated: true,
      admin_id: 42,
      auth_token_version: 3,
      destroy(callback) {
        callback();
      },
    },
    adminRecord: {
      _id: "admin-record",
      admin_id: 42,
      admin_username: "user-42",
      admin_fname: "Test",
      admin_lname: "User",
      admin_designation: 1,
      admin_status: 1,
      auth_token_version: 3,
      ...(mustChangePassword === undefined
        ? {}
        : { must_change_password: mustChangePassword }),
    },
  };
}

function createResponse() {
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

async function runMiddleware(t, req) {
  t.mock.method(Admin, "findOne", async () => req.adminRecord);
  const res = createResponse();
  let nextCalled = false;

  await authMiddleware(req, res, () => {
    nextCalled = true;
  });

  return { res, nextCalled, req };
}

test("blocks protected API requests while first-login password change is pending", async (t) => {
  const result = await runMiddleware(
    t,
    createRequest({ mustChangePassword: true })
  );

  assert.equal(result.res.statusCode, 403);
  assert.equal(result.res.body.code, "PASSWORD_CHANGE_REQUIRED");
  assert.equal(result.nextCalled, false);
});

test("allows only the authenticated password-change endpoint while pending", async (t) => {
  const result = await runMiddleware(
    t,
    createRequest({
      mustChangePassword: true,
      method: "PUT",
      baseUrl: "/api/profile",
      path: "/password",
    })
  );

  assert.equal(result.nextCalled, true);
  assert.equal(result.req.user.must_change_password, true);
});

test("does not force existing accounts without the new flag to change passwords", async (t) => {
  const result = await runMiddleware(t, createRequest({}));

  assert.equal(result.nextCalled, true);
  assert.equal(result.req.user.must_change_password, false);
});

test("does not allow other profile operations or methods during password change", async (t) => {
  const result = await runMiddleware(
    t,
    createRequest({
      mustChangePassword: true,
      method: "GET",
      baseUrl: "/api/profile",
      path: "/password",
    })
  );

  assert.equal(result.res.statusCode, 403);
  assert.equal(result.res.body.code, "PASSWORD_CHANGE_REQUIRED");
  assert.equal(result.nextCalled, false);
});
