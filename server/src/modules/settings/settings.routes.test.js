import test from "node:test";
import assert from "node:assert/strict";
import multer from "multer";
import {
  requireRequestedWebsiteSettingsUploads,
  requireSettingsAccess,
  respondToWebsiteSettingsUploadError,
} from "./settings.routes.js";

function checkPermission(activePrivilege) {
  const result = { nextCalled: false, status: 200, body: null };
  const response = {
    status(status) {
      result.status = status;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };
  requireSettingsAccess(
    { activePrivilege },
    response,
    () => {
      result.nextCalled = true;
    }
  );
  return result;
}

test("Website Settings access permits the original settings menu permission", () => {
  const result = checkPermission({ role_id: 4, menu_ids: [3] });
  assert.equal(result.nextCalled, true);
  assert.equal(result.status, 200);
});

test("Website Settings access permits the Super Admin role", () => {
  const result = checkPermission({ role_id: 1, menu_ids: [] });
  assert.equal(result.nextCalled, true);
});

test("Website Settings access rejects users without its menu permission", () => {
  const result = checkPermission({ role_id: 4, menu_ids: [5] });
  assert.equal(result.nextCalled, false);
  assert.equal(result.status, 403);
  assert.match(result.body.message, /permission/i);
});

test("Website Settings reports unsupported logo uploads as a client error", () => {
  const result = { status: 200, body: null };
  const response = {
    status(status) {
      result.status = status;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };

  respondToWebsiteSettingsUploadError(
    Object.assign(
      new Error("Logo and favicon must be supported image or PDF files."),
      { statusCode: 415 }
    ),
    response,
    () => assert.fail("Upload errors must not continue to the update controller.")
  );

  assert.equal(result.status, 415);
  assert.equal(result.body.success, false);
  assert.match(result.body.message, /supported image or PDF/);
});

test("Website Settings reports oversized logo uploads as HTTP 413", () => {
  const result = { status: 200, body: null };
  const response = {
    status(status) {
      result.status = status;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };

  respondToWebsiteSettingsUploadError(
    new multer.MulterError("LIMIT_FILE_SIZE"),
    response,
    () => assert.fail("Upload errors must not continue to the update controller.")
  );

  assert.equal(result.status, 413);
  assert.equal(result.body.success, false);
});

test("Website Settings rejects a requested header logo when Multer received no file", () => {
  const result = { status: 200, body: null, nextCalled: false };
  const response = {
    status(status) {
      result.status = status;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };

  requireRequestedWebsiteSettingsUploads(
    { body: { logo_upload_requested: "true" }, files: {} },
    response,
    () => {
      result.nextCalled = true;
    }
  );

  assert.equal(result.status, 400);
  assert.equal(result.nextCalled, false);
  assert.match(result.body.message, /not received/i);
});

test("Website Settings rejects a logo value when the request contains no multipart file", () => {
  let nextCalled = false;
  const response = {
    status(status) {
      assert.equal(status, 400);
      return this;
    },
    json(body) {
      assert.equal(body.success, false);
      return this;
    },
  };

  requireRequestedWebsiteSettingsUploads(
    { body: { logo: {} }, files: {} },
    response,
    () => {
      nextCalled = true;
    }
  );
  assert.equal(nextCalled, false);
});

test("Website Settings allows an ordinary settings update without a logo replacement", () => {
  let nextCalled = false;
  requireRequestedWebsiteSettingsUploads(
    { body: {}, files: {} },
    {},
    () => {
      nextCalled = true;
    }
  );
  assert.equal(nextCalled, true);
});

test("Website Settings accepts a requested header logo after the file is received", () => {
  let nextCalled = false;
  requireRequestedWebsiteSettingsUploads(
    {
      body: { logo_upload_requested: "true" },
      files: { logo: [{ filename: "new-header-logo.png" }] },
    },
    {},
    () => {
      nextCalled = true;
    }
  );
  assert.equal(nextCalled, true);
});

test("Website Settings rejects a requested footer logo when Multer received no file", () => {
  let nextCalled = false;
  const response = {
    status(status) {
      assert.equal(status, 400);
      return this;
    },
    json(body) {
      assert.equal(body.success, false);
      assert.match(body.message, /footer logo/);
      return this;
    },
  };
  requireRequestedWebsiteSettingsUploads(
    { body: { favicon_upload_requested: "true" }, files: {} },
    response,
    () => {
      nextCalled = true;
    }
  );
  assert.equal(nextCalled, false);
});

test("Website Settings accepts a requested footer logo after the file is received", () => {
  let nextCalled = false;
  requireRequestedWebsiteSettingsUploads(
    {
      body: { favicon_upload_requested: "true" },
      files: { favicon: [{ filename: "new-footer-logo.png" }] },
    },
    {},
    () => {
      nextCalled = true;
    }
  );
  assert.equal(nextCalled, true);
});
