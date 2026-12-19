import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeLegacyMessageId,
  getLegacyMessageIdConfig,
} from "./legacyMessageId.js";

const config = {
  method: "AES-256-CBC",
  secretKey: "test-secret",
  secretIv: "test-iv",
};
const validToken = "R2piZ29VZ3J0M01mcjN6TG9zUDZhQT09";
const nonnumericToken = "MjlxK2lRbDBnQkV5TFhadkdmTDEzUT09";

test("decodes the original CodeIgniter double-base64 Message Board identifier", () => {
  assert.equal(decodeLegacyMessageId(validToken, config), 8);
});

test("rejects malformed, tampered, and nonnumeric Message Board identifiers", () => {
  const tamperedToken = `${validToken.slice(0, -4)}AAAA`;

  assert.equal(decodeLegacyMessageId("not-a-token", config), null);
  assert.equal(decodeLegacyMessageId(tamperedToken, config), null);
  assert.equal(decodeLegacyMessageId(nonnumericToken, config), null);
});

test("requires complete server-side legacy encryption configuration", () => {
  assert.equal(getLegacyMessageIdConfig({}), null);
  assert.equal(
    getLegacyMessageIdConfig({
      LEGACY_MESSAGE_ID_ENCRYPT_METHOD: "AES-256-CBC",
      LEGACY_MESSAGE_ID_SECRET_KEY: "test-secret",
      LEGACY_MESSAGE_ID_SECRET_IV: "test-iv",
    }).method,
    "AES-256-CBC"
  );
});
