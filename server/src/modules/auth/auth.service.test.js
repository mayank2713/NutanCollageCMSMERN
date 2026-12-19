import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import Admin from "../admin/admin.model.js";
import { authenticateAdmin } from "./auth.service.js";
import { completeAdminPasswordReset } from "./passwordReset.service.js";

function createAdminRecord(passwordHash) {
  return {
    admin_id: 42,
    admin_username: "user-42",
    admin_fname: "Test",
    admin_lname: "User",
    admin_designation: 1,
    admin_status: 1,
    password_hash: passwordHash,
    must_change_password: true,
    failed_login_attempts: 0,
    last_failed_login: null,
    locked_until: null,
    async save() {},
  };
}

function mockAdminLookup(t, admin) {
  t.mock.method(Admin, "findOne", () => ({
    select: async () => admin,
  }));
}

test("authenticates the temporary password and returns only safe first-login state", async (t) => {
  const passwordHash = await bcrypt.hash("TempPass1!", 4);
  mockAdminLookup(t, createAdminRecord(passwordHash));

  const authenticatedAdmin = await authenticateAdmin(
    "user-42",
    "TempPass1!"
  );

  assert.equal(authenticatedAdmin.must_change_password, true);
  assert.equal("password_hash" in authenticatedAdmin, false);
});

test("rejects the temporary password after it has been replaced", async (t) => {
  const changedPasswordHash = await bcrypt.hash("NewPass2!", 4);
  const admin = createAdminRecord(changedPasswordHash);
  mockAdminLookup(t, admin);

  await assert.rejects(
    authenticateAdmin("user-42", "TempPass1!"),
    /Invalid username or password/
  );

  const authenticatedAdmin = await authenticateAdmin(
    "user-42",
    "NewPass2!"
  );
  assert.equal(authenticatedAdmin.admin_id, 42);
});

test("a successful password reset also clears the first-login requirement", async (t) => {
  let savedUpdate;
  t.mock.method(
    Admin,
    "findOneAndUpdate",
    async (_filter, update) => {
      savedUpdate = update;
      return { admin_id: 42 };
    }
  );

  await completeAdminPasswordReset({
    token: "single-use-reset-token",
    password: "NewPass2!",
    confirmPassword: "NewPass2!",
  });

  assert.equal(savedUpdate.$set.must_change_password, false);
  assert.equal(savedUpdate.$inc.auth_token_version, 1);
});
