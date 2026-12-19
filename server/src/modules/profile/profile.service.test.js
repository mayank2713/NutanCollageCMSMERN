import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import Admin from "../admin/admin.model.js";
import {
  changeOwnPassword,
  validatePasswordChangePayload,
  validateProfilePayload,
} from "./profile.service.js";

const validPayload = {
  fname: "Asha Devi",
  lname: "Sharma",
  email: "asha@example.gov.in",
  mob: "9876543210",
  alternate_emailid: "",
  alternate_mob: "",
};

test("validates fields allowed by the original profile form", () => {
  const result = validateProfilePayload(validPayload, {}, {});

  assert.deepEqual(result, {
    fname: "Asha Devi",
    lname: "Sharma",
    email: "asha@example.gov.in",
    mobile: "9876543210",
    alternateEmail: "",
    alternateMobile: "",
  });
});

test("keeps an existing primary email and mobile read-only despite forged values", () => {
  const result = validateProfilePayload(
    {
      ...validPayload,
      email: "attacker@example.com",
      mob: "1111111111",
    },
    {
      admin_email: "current@example.gov.in",
      admin_mobile: "9999999999",
    },
    {}
  );

  assert.equal(result.email, "current@example.gov.in");
  assert.equal(result.mobile, "9999999999");
});

test("rejects invalid primary and alternate contact values with field errors", () => {
  assert.throws(
    () =>
      validateProfilePayload(
        {
          ...validPayload,
          email: "not-an-email",
          mob: "123",
          alternate_emailid: "also-invalid",
          alternate_mob: "1234",
        },
        {},
        {}
      ),
    (error) => {
      assert.equal(error.code, "PROFILE_VALIDATION_ERROR");
      assert.deepEqual(Object.keys(error.fieldErrors).sort(), [
        "alternate_emailid",
        "alternate_mob",
        "email",
        "mob",
      ]);
      return true;
    }
  );
});

test("preserves alternate contacts if omitted from a partial update", () => {
  const result = validateProfilePayload(
    {
      fname: "Asha",
      lname: "Sharma",
      email: "",
      mob: "",
    },
    {
      admin_email: "asha@example.gov.in",
      admin_mobile: "9876543210",
    },
    {
      alternate_email: "alt@example.gov.in",
      alternate_mobile_no: "9123456789",
    }
  );

  assert.equal(result.alternateEmail, "alt@example.gov.in");
  assert.equal(result.alternateMobile, "9123456789");
});

test("validates the original change-password policy and confirmation", () => {
  const result = validatePasswordChangePayload({
    currentPassword: "OldPass1",
    newPassword: "NewPass2",
    confirmPassword: "NewPass2",
  });

  assert.deepEqual(result, {
    currentPassword: "OldPass1",
    newPassword: "NewPass2",
  });
});

test("rejects a weak change-password value", () => {
  assert.throws(
    () =>
      validatePasswordChangePayload({
        currentPassword: "OldPass1",
        newPassword: "weak",
        confirmPassword: "weak",
      }),
    (error) => {
      assert.equal(error.code, "PROFILE_VALIDATION_ERROR");
      assert.ok(error.fieldErrors.newPassword);
      return true;
    }
  );
});

test("rejects a mismatched change-password confirmation", () => {
  assert.throws(
    () =>
      validatePasswordChangePayload({
        currentPassword: "OldPass1",
        newPassword: "NewPass2",
        confirmPassword: "Different1",
      }),
    (error) => {
      assert.equal(error.code, "PROFILE_VALIDATION_ERROR");
      assert.ok(error.fieldErrors.confirmPassword);
      return true;
    }
  );
});

test("clears the first-login requirement after changing the temporary password", async (t) => {
  const currentHash = await bcrypt.hash("TempPass1!", 4);
  const admin = {
    admin_id: 42,
    admin_status: 1,
    auth_token_version: 3,
    password_hash: currentHash,
    must_change_password: true,
  };
  let savedUpdate;

  t.mock.method(Admin, "findOne", () => ({
    select: async () => admin,
  }));
  t.mock.method(Admin, "updateOne", async (_filter, update) => {
    savedUpdate = update;
    return { matchedCount: 1 };
  });

  const nextTokenVersion = await changeOwnPassword({
    adminId: 42,
    payload: {
      currentPassword: "TempPass1!",
      newPassword: "NewPass2!",
      confirmPassword: "NewPass2!",
    },
  });

  assert.equal(nextTokenVersion, 4);
  assert.equal(savedUpdate.$set.must_change_password, false);
  assert.equal(
    await bcrypt.compare("NewPass2!", savedUpdate.$set.password_hash),
    true
  );
});
