import test from "node:test";
import assert from "node:assert/strict";
import {
  maskEmail,
  maskMobile,
  createRecoveryContext,
  consumeRecoveryContext,
} from "./usernameRecovery.service.js";

test("maskEmail and maskMobile mask sensitive parts", () => {
  assert.equal(maskEmail("mukesh@gmail.com"), "m*****@gmail.com");
  assert.equal(maskEmail("invalid"), "");
  assert.equal(maskMobile("9876543242"), "98XXXXXX42");
  assert.equal(maskMobile("+91 9876543242"), "98XXXXXX42");
});

test("createRecoveryContext and consumeRecoveryContext enforce single-use, expiry, and channel availability", () => {
  const now = 1_700_000_000_000;
  const ref = createRecoveryContext({ adminId: 5, hasEmail: true, hasMobile: false }, now);

  // Rejects unregistered channel
  const badChannel = consumeRecoveryContext(ref, "mobile", now + 1000);
  assert.equal(badChannel.ok, false);

  // Succeeds on registered channel
  const ok = consumeRecoveryContext(ref, "email", now + 1000);
  assert.equal(ok.ok, true);
  assert.equal(ok.adminId, 5);

  // Rejects reuse
  const reuse = consumeRecoveryContext(ref, "email", now + 2000);
  assert.equal(reuse.ok, false);

  // Rejects expired
  const expiredRef = createRecoveryContext({ adminId: 6, hasEmail: true, hasMobile: true }, now);
  const expired = consumeRecoveryContext(expiredRef, "email", now + 11 * 60 * 1000);
  assert.equal(expired.ok, false);
});
