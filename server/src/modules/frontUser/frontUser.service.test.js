import assert from "node:assert/strict";
import test from "node:test";
import {
  canManageFrontUserDetails,
  getFrontUser,
  hasFrontUserMenuAccess,
  listFrontUsers,
  updateFrontUser,
} from "./frontUser.service.js";

function query(value) {
  return {
    select() { return this; },
    sort() { return this; },
    skip() { return this; },
    limit() { return this; },
    lean: async () => value,
  };
}

test("Front User listing preserves source filters, sort and ten-row pagination", async () => {
  let filter;
  let options;
  const record = {
    user_id: 7,
    user_full_name: "a1b2c3d4",
    user_email: "admin@example.test",
    user_type: 1,
    username: "vendor7",
    user_mobile: 1234567890,
    status: 0,
    user_password: "must-not-be-returned",
  };
  const models = {
    FrontUser: {
      find(value) {
        filter = value;
        return {
          select() { return this; },
          sort(value) { options = { sort: value }; return this; },
          skip(value) { options.skip = value; return this; },
          limit(value) { options.limit = value; return this; },
          lean: async () => [record],
        };
      },
      countDocuments: async () => 11,
    },
  };

  const result = await listFrontUsers(
    { page: "2", search: "vendor", status: "0" },
    models
  );

  assert.deepEqual(filter.user_type, { $in: [1, 2] });
  assert.equal(filter.status, 0);
  assert.equal(filter.$or.length, 3);
  assert.deepEqual(options, {
    sort: { user_id: -1 },
    skip: 10,
    limit: 10,
  });
  assert.equal(result.total, 11);
  assert.equal(result.page, 2);
  assert.equal(result.data[0].name, null);
  assert.equal(result.data[0].nameEncrypted, true);
  assert.equal("user_password" in result.data[0], false);
});

test("Front User detail returns safe fields and marks encrypted names without exposing them", async () => {
  const result = await getFrontUser(
    "7",
    { role_name: "SUPER ADMIN" },
    {
      FrontUser: {
        findOne: () => query({
          user_id: 7,
          user_full_name: "a1b2c3d4",
          user_email: "user@example.test",
          user_mobile: 1234567890,
          user_type: 1,
          status: 1,
          user_email_verification_code: "private",
          user_password: "private",
          access_token: "private",
        }),
      },
    }
  );

  assert.equal(result.user_id, 7);
  assert.equal(result.name, null);
  assert.equal(result.nameEncrypted, true);
  assert.equal(result.user_email, "user@example.test");
  assert.equal("user_password" in result, false);
  assert.equal("access_token" in result, false);
  assert.equal("user_email_verification_code" in result, false);
});

test("Front User status/contact update validates uniqueness, clears legacy session tokens and writes admin audit", async () => {
  let savedUpdate;
  let savedLog;
  const currentUser = { user_id: 7 };
  const updatedUser = {
    user_id: 7,
    user_full_name: "plain name",
    user_email: "new@example.test",
    user_mobile: 1234567890,
    user_type: 1,
    status: 1,
  };
  const models = {
    FrontUser: {
      findOne: () => query(currentUser),
      exists: async () => null,
      findOneAndUpdate(_filter, update) {
        savedUpdate = update.$set;
        return query(updatedUser);
      },
    },
    FrontUserAdminActivityLog: {
      create: async (record) => { savedLog = record; },
    },
    nextAdminActivityLogId: async () => 90,
  };

  const result = await updateFrontUser(
    7,
    { email: " new@example.test ", mobile: "1234567890", status: "1" },
    { adminId: 3, roleName: "ADMIN" },
    { ipAddress: "127.0.0.1", userAgent: "test-agent" },
    models
  );

  assert.equal(result.status, 1);
  assert.equal(savedUpdate.status, 1);
  assert.equal(savedUpdate.user_email, "new@example.test");
  assert.equal(savedUpdate.user_mobile, 1234567890);
  assert.equal(savedUpdate.access_token, null);
  assert.equal(savedUpdate.token_date_time, null);
  assert.equal(savedUpdate.user_auth_token_datetime, null);
  assert.equal(savedUpdate.modify_by_admin, 3);
  assert.equal(savedLog.id, 90);
  assert.equal(savedLog.log_uid, 3);
  assert.equal(savedLog.log_page, "Frontuser/update_user_status");
  assert.match(savedLog.log_activity, /Active/);
  assert.equal(savedLog.log_remote_address, "127.0.0.1");
});

test("Front User duplicate contacts and invalid status are rejected", async () => {
  let updates = 0;
  const models = {
    FrontUser: {
      findOne: () => query({ user_id: 7 }),
      exists: async () => ({ user_id: 8 }),
      findOneAndUpdate: async () => { updates += 1; },
    },
    FrontUserAdminActivityLog: { create: async () => {} },
  };

  await assert.rejects(
    updateFrontUser(
      7,
      { email: "duplicate@example.test", mobile: "1234567890", status: 1 },
      { adminId: 3, roleName: "ADMIN" },
      {},
      models
    ),
    /Email already exists/
  );
  await assert.rejects(
    updateFrontUser(
      7,
      { email: "unique@example.test", mobile: "1234567890", status: 3 },
      { adminId: 3, roleName: "ADMIN" },
      {},
      {
        ...models,
        FrontUser: {
          ...models.FrontUser,
          exists: async () => null,
        },
      }
    ),
    /Select Pending or Approve\/Active/
  );
  assert.equal(updates, 0);
});

test("Front User details require original admin role and menu access", async () => {
  assert.equal(hasFrontUserMenuAccess({ menu_ids: [297] }), true);
  assert.equal(hasFrontUserMenuAccess({ menu_ids: [296] }), false);
  assert.equal(canManageFrontUserDetails({ role_name: "SUPER_ADMIN" }), true);
  assert.equal(canManageFrontUserDetails({ role_name: "EDITOR" }), false);
  await assert.rejects(
    listFrontUsers(
      { status: "3" },
      { FrontUser: { find: () => { throw new Error("must not query"); } } }
    ),
    /Status filter/
  );
  await assert.rejects(
    getFrontUser("bad-id", { role_name: "ADMIN" }, { FrontUser: {} }),
    /positive integer/
  );
});
