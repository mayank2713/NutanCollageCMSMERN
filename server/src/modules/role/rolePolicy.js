export const ROLE_IDS = Object.freeze({
  SUPER_ADMIN: 1,
  ADMINISTRATOR: 2,
  // Keep the legacy ID neutral: the SQL seed and CI constants disagree.
  ROLE_3: 3,
});

const roleMappingPolicies = Object.freeze({
  [ROLE_IDS.SUPER_ADMIN]: Object.freeze({
    assignableRoleIds: Object.freeze([
      ROLE_IDS.ADMINISTRATOR,
      ROLE_IDS.ROLE_3,
    ]),
    manageablePrimaryRoleIds: Object.freeze([
      ROLE_IDS.SUPER_ADMIN,
      ROLE_IDS.ADMINISTRATOR,
      ROLE_IDS.ROLE_3,
    ]),
  }),
  [ROLE_IDS.ADMINISTRATOR]: Object.freeze({
    assignableRoleIds: Object.freeze([ROLE_IDS.ROLE_3]),
    manageablePrimaryRoleIds: Object.freeze([ROLE_IDS.ROLE_3]),
  }),
});

function normalizeRoleId(value) {
  const roleId = Number(value);
  return Number.isSafeInteger(roleId) && roleId > 0
    ? roleId
    : null;
}

export function getRoleMappingPolicy(roleId) {
  return roleMappingPolicies[normalizeRoleId(roleId)] || null;
}

export function isRoleMappingManager(roleId) {
  return getRoleMappingPolicy(roleId) !== null;
}

export function getAssignableMappingRoleIds(roleId) {
  return [
    ...(getRoleMappingPolicy(roleId)?.assignableRoleIds || []),
  ];
}

export function getManageablePrimaryRoleIds(roleId) {
  return [
    ...(getRoleMappingPolicy(roleId)?.manageablePrimaryRoleIds || []),
  ];
}

export function canAssignMappedRole(actorRoleId, targetRoleId) {
  const roleId = normalizeRoleId(targetRoleId);
  return roleId !== null &&
    getRoleMappingPolicy(actorRoleId)?.assignableRoleIds.includes(roleId) === true;
}

export function canManageMappedTarget(actorRoleId, targetPrimaryRoleId) {
  const roleId = normalizeRoleId(targetPrimaryRoleId);
  return roleId !== null &&
    getRoleMappingPolicy(actorRoleId)?.manageablePrimaryRoleIds.includes(roleId) === true;
}

export function canActivateMappedAssignment({
  primaryRoleId,
  assignmentRoleId,
  grantorRoleId,
}) {
  const primaryId = normalizeRoleId(primaryRoleId);
  const assignmentId = normalizeRoleId(assignmentRoleId);

  if (primaryId === null || assignmentId === null) {
    return false;
  }

  if (assignmentId === primaryId) {
    return true;
  }

  return canManageMappedTarget(grantorRoleId, primaryId) &&
    canAssignMappedRole(grantorRoleId, assignmentId);
}
