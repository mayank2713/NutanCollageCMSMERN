import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeMobileNumber,
  isMpsevaConfigured,
  sendPasswordResetSms,
} from "./passwordResetSms.service.js";

test("normalizeMobileNumber normalizes 10-digit and +91 numbers and rejects invalid ones", () => {
  assert.equal(normalizeMobileNumber("9876543210"), "9876543210");
  assert.equal(normalizeMobileNumber("+91 98765-43210"), "9876543210");
  assert.equal(normalizeMobileNumber("12345"), null);
  assert.equal(normalizeMobileNumber("1234567890"), null);
});

test("isMpsevaConfigured requires MPSEVA_SMS_ENABLED=true and all credentials", () => {
  assert.equal(isMpsevaConfigured({ MPSEVA_SMS_ENABLED: "false" }), false);
  assert.equal(
    isMpsevaConfigured({
      MPSEVA_SMS_ENABLED: "true",
      MPSEVA_SMS_USERNAME: "u",
      MPSEVA_SMS_PASSWORD_SHA1: "p",
      MPSEVA_SMS_KEY_SUFFIX: "k",
      MPSEVA_SMS_SENDER_ID: "MPSEVA",
      MPSEVA_SMS_DLT_TEMPLATE_ID: "12345",
    }),
    true
  );
});

test("sendPasswordResetSms handles mocked 402 success, gateway rejection, and timeout", async () => {
  const env = {
    MPSEVA_SMS_ENABLED: "true",
    MPSEVA_SMS_USERNAME: "u",
    MPSEVA_SMS_PASSWORD_SHA1: "p",
    MPSEVA_SMS_KEY_SUFFIX: "k",
    MPSEVA_SMS_SENDER_ID: "MPSEVA",
    MPSEVA_SMS_DLT_TEMPLATE_ID: "12345",
    MPSEVA_SMS_SERVICE_TYPE: "singlemsg",
  };

  const ok = await sendPasswordResetSms(
    {
      mobile: "9876543210",
      name: "Admin",
      resetUrl: "http://localhost:5175/reset-password/tok",
    },
    {
      env,
      fetchImpl: async () => ({
        ok: true,
        text: async () => "402,MsgID=123",
      }),
    }
  );
  assert.equal(ok.ok, true);
  assert.equal(ok.code, "402");

  const rejected = await sendPasswordResetSms(
    {
      mobile: "9876543210",
      name: "Admin",
      resetUrl: "http://localhost:5175/reset-password/tok",
    },
    {
      env,
      fetchImpl: async () => ({
        ok: true,
        text: async () => "403,Invalid",
      }),
    }
  );
  assert.equal(rejected.ok, false);
  assert.match(rejected.error, /rejected/i);

  const timedOut = await sendPasswordResetSms(
    {
      mobile: "9876543210",
      name: "Admin",
      resetUrl: "http://localhost:5175/reset-password/tok",
    },
    {
      env,
      fetchImpl: async () => {
        throw new Error("The operation was aborted due to timeout");
      },
    }
  );
  assert.equal(timedOut.ok, false);
  assert.match(timedOut.error, /timeout/i);
});
