import assert from "node:assert/strict";
import test from "node:test";
import { dedupePendingRequest } from "./dedupePendingRequest.js";

test("shares an in-flight request and allows a later fresh request", async () => {
  let calls = 0;
  let resolveRequest;
  const request = () => {
    calls += 1;
    return new Promise((resolve) => {
      resolveRequest = resolve;
    });
  };

  const first = dedupePendingRequest("public-site-test", request);
  const second = dedupePendingRequest("public-site-test", request);
  assert.equal(first, second);

  await Promise.resolve();
  assert.equal(calls, 1);
  resolveRequest({ settings: {} });
  assert.deepEqual(await Promise.all([first, second]), [
    { settings: {} },
    { settings: {} },
  ]);

  await dedupePendingRequest("public-site-test", async () => {
    calls += 1;
    return { settings: { updated: true } };
  });
  assert.equal(calls, 2);
});

test("clears a rejected request so callers can retry", async () => {
  let calls = 0;
  await assert.rejects(
    dedupePendingRequest("public-site-retry-test", async () => {
      calls += 1;
      throw new Error("temporary failure");
    }),
    /temporary failure/
  );

  assert.equal(
    await dedupePendingRequest("public-site-retry-test", async () => {
      calls += 1;
      return "recovered";
    }),
    "recovered"
  );
  assert.equal(calls, 2);
});
