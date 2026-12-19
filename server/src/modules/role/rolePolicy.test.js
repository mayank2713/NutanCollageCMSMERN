import assert from "node:assert/strict";
import test from "node:test";

import {
  canActivateMappedAssignment,
  canAssignMappedRole,
  canManageMappedTarget,
  getAssignableMappingRoleIds,
  getManageablePrimaryRoleIds,
} from "./rolePolicy.js";

test("Super Admin mapping rules match the source-backed role scope", () => {
  assert.deepEqual(getAssignableMappingRoleIds(1), [2, 3]);
  assert.deepEqual(getManageablePrimaryRoleIds(1), [1, 2, 3]);
  assert.equal(canAssignMappedRole(1, 1), false);
  assert.equal(canManageMappedTarget(1, 4), false);
});

test("Administrator mappings are limited to role 3 and role-3 targets", () => {
  assert.deepEqual(getAssignableMappingRoleIds(2), [3]);
  assert.deepEqual(getManageablePrimaryRoleIds(2), [3]);
  assert.equal(canAssignMappedRole(2, 2), false);
  assert.equal(canManageMappedTarget(2, 2), false);
});

test("assignment activation rejects grants outside actor and target scope", () => {
  assert.equal(
    canActivateMappedAssignment({
      primaryRoleId: 4,
      assignmentRoleId: 1,
      grantorRoleId: 1,
    }),
    false
  );
  assert.equal(
    canActivateMappedAssignment({
      primaryRoleId: 3,
      assignmentRoleId: 3,
      grantorRoleId: 2,
    }),
    true
  );
  assert.equal(
    canActivateMappedAssignment({
      primaryRoleId: 3,
      assignmentRoleId: 2,
      grantorRoleId: 2,
    }),
    false
  );
});
