import assert from "node:assert/strict";
import test from "node:test";
import {
  requireFrontUserDetailsAccess,
  requireFrontUserMenuAccess,
} from "./frontUser.controller.js";

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("Front User routes require menu 297 and restrict details to admins", () => {
  let nextCalled = false;
  const allowedResponse = response();
  requireFrontUserMenuAccess(
    { activePrivilege: { menu_ids: [297] } },
    allowedResponse,
    () => { nextCalled = true; }
  );
  assert.equal(nextCalled, true);

  const deniedMenu = response();
  requireFrontUserMenuAccess(
    { activePrivilege: { menu_ids: [296] } },
    deniedMenu,
    () => { throw new Error("denied user must not pass"); }
  );
  assert.equal(deniedMenu.statusCode, 403);

  const deniedDetails = response();
  requireFrontUserDetailsAccess(
    { activePrivilege: { role_name: "EDITOR" } },
    deniedDetails,
    () => { throw new Error("non-admin must not pass"); }
  );
  assert.equal(deniedDetails.statusCode, 403);
});
