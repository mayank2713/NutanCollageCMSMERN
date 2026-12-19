
import PrivilegeAssignment from "./privilegeAssignment.model.js";
import Role from "../role/role.model.js";
import Menu from "../menu/menu.model.js";
import Admin from "../admin/admin.model.js";
import { canActivateMappedAssignment } from "../role/rolePolicy.js";

// --------------------------------------------------
// Determine whether an assignment is currently eligible
// --------------------------------------------------
export const isAssignmentDateEligible = (
  assignment,
  now = new Date(),
  allowUndatedDefault = false
) => {
  const fromDate = assignment.from_date;
  const toDate = assignment.to_date;

  if (fromDate == null && toDate == null) {
    return allowUndatedDefault ||
      Number(assignment.is_default) === 1;
  }

  if (fromDate == null || toDate == null) {
    return false;
  }

  const from = new Date(fromDate);
  const to = new Date(toDate);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return false;
  }

  return now >= from && now <= to;
};

const getAssignmentGrantorRoleId = async (assignment) => {
  const grantorId = Number(assignment.added_by);

  if (!Number.isInteger(grantorId) || grantorId < 1) {
    return null;
  }

  const grantor = await Admin.findOne({
    admin_id: grantorId,
  })
    .select("admin_id admin_upm_id")
    .lean();

  return grantor ? Number(grantor.admin_upm_id) : null;
};

export const isAssignmentAuthorizedForPrimaryRole = async (
  assignment,
  primaryRoleId
) => {
  const assignmentRoleId = Number(assignment.fk_upm_id);

  if (assignmentRoleId === Number(primaryRoleId)) {
    return true;
  }

  const grantorRoleId =
    await getAssignmentGrantorRoleId(assignment);

  return canActivateMappedAssignment({
    primaryRoleId,
    assignmentRoleId,
    grantorRoleId,
  });
};

// --------------------------------------------------
// Get eligible assignments belonging to this admin
// --------------------------------------------------
export const getEligibleAssignments = async (adminId) => {
  const numericAdminId = Number(adminId);

  if (!Number.isInteger(numericAdminId) || numericAdminId < 1) {
    throw new Error("INVALID_ADMIN_ID");
  }

  const [admin, assignments] = await Promise.all([
    Admin.findOne({
      admin_id: numericAdminId,
      admin_status: 1,
    })
      .select("admin_id admin_upm_id")
      .lean(),

    PrivilegeAssignment.find({
      fk_admin_id: numericAdminId,
      status: 1,
      is_delete: 0,
    })
      .sort({ id: 1 })
      .lean(),
  ]);

  if (!admin) {
    throw new Error("ADMIN_NOT_FOUND_OR_INACTIVE");
  }

  const primaryRoleId = Number(admin.admin_upm_id);
  const now = new Date();
  const dateEligibleAssignments = assignments.filter(
    (assignment) =>
      isAssignmentDateEligible(assignment, now)
  );

  return Promise.all(
    dateEligibleAssignments.map(async (assignment) => ({
      assignment,
      authorized: await isAssignmentAuthorizedForPrimaryRole(
        assignment,
        primaryRoleId
      ),
    }))
  ).then((results) =>
    results
      .filter((result) => result.authorized)
      .map((result) => result.assignment)
  );
};

// --------------------------------------------------
// Get assigned active menus and their active ancestors
//
// menuIds: explicitly assigned menu IDs only.
// menus: assigned active menus + active ancestors for hierarchy.
// Ancestors do not become additional permissions.
// --------------------------------------------------
const getAssignedMenusWithAncestors = async (rawMenuIds) => {
  const menuIds = [
    ...new Set(
      rawMenuIds
        .map(Number)
        .filter((id) => Number.isInteger(id) && id > 0)
    ),
  ];

  if (menuIds.length === 0) {
    return { menuIds, menus: [] };
  }

  const assignedMenus = await Menu.find({
    id: { $in: menuIds },
    is_active: 1,
  }).lean();

  const menuMap = new Map();

  for (const menu of assignedMenus) {
    menuMap.set(Number(menu.id), menu);
  }

  const visitedIds = new Set(menuIds);

  let pendingParentIds = [
    ...new Set(
      assignedMenus
        .map((menu) => Number(menu.p_menu_id))
        .filter((id) => Number.isInteger(id) && id > 0)
    ),
  ];

  while (pendingParentIds.length > 0) {
    const nextIds = pendingParentIds.filter(
      (id) => !visitedIds.has(id)
    );

    if (nextIds.length === 0) break;

    nextIds.forEach((id) => visitedIds.add(id));

    const parentRecords = await Menu.find({
      id: { $in: nextIds },
    }).lean();

    const nextParentIds = [];

    for (const parent of parentRecords) {
      const parentId = Number(parent.id);

      if (Number(parent.is_active) === 1) {
        menuMap.set(parentId, parent);
      }

      const grandParentId = Number(parent.p_menu_id);

      if (
        Number.isInteger(grandParentId) &&
        grandParentId > 0 &&
        !visitedIds.has(grandParentId)
      ) {
        nextParentIds.push(grandParentId);
      }
    }

    pendingParentIds = [...new Set(nextParentIds)];
  }

  const menus = [...menuMap.values()].sort(
    (a, b) =>
      Number(a.p_menu_id || 0) - Number(b.p_menu_id || 0) ||
      Number(a.s_order || 0) - Number(b.s_order || 0) ||
      Number(a.id) - Number(b.id)
  );

  return { menuIds, menus };
};

// --------------------------------------------------
// Resolve role and its permitted menus
// --------------------------------------------------
const resolveRoleMenus = async (role) => {
  const rawMenuIds = String(role.upm_range ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter((value) => /^\d+$/.test(value))
    .map(Number);

  const { menuIds, menus } =
    await getAssignedMenusWithAncestors(rawMenuIds);

  return { menuIds, menus };
};

// --------------------------------------------------
// Resolve an assignment by ID, verifying ownership
// --------------------------------------------------
export const resolveAssignment = async (adminId, assignmentId) => {
  const numericAdminId = Number(adminId);
  const numericAssignmentId = Number(assignmentId);

  if (
    !Number.isInteger(numericAdminId) ||
    numericAdminId < 1 ||
    !Number.isInteger(numericAssignmentId) ||
    numericAssignmentId < 1
  ) {
    throw new Error("INVALID_ASSIGNMENT_ID");
  }

  const [admin, assignment] = await Promise.all([
    Admin.findOne({
      admin_id: numericAdminId,
      admin_status: 1,
    })
      .select("admin_id admin_upm_id")
      .lean(),

    PrivilegeAssignment.findOne({
      id: numericAssignmentId,
      fk_admin_id: numericAdminId,
      status: 1,
      is_delete: 0,
    }).lean(),
  ]);

  if (!admin) {
    throw new Error("ADMIN_NOT_FOUND_OR_INACTIVE");
  }

  if (!assignment) {
    throw new Error("ASSIGNMENT_NOT_FOUND_OR_UNAUTHORIZED");
  }

  if (!isAssignmentDateEligible(assignment)) {
    throw new Error("ASSIGNMENT_NOT_ELIGIBLE");
  }

  const primaryRoleId = Number(admin.admin_upm_id);

  if (!Number.isInteger(primaryRoleId) || primaryRoleId < 1) {
    throw new Error("PRIMARY_ROLE_NOT_CONFIGURED");
  }

  if (
    !(await isAssignmentAuthorizedForPrimaryRole(
      assignment,
      primaryRoleId
    ))
  ) {
    throw new Error("ASSIGNMENT_GRANT_NOT_AUTHORIZED");
  }

  const role = await Role.findOne({
    id: Number(assignment.fk_upm_id),
    isdelete: 0,
  }).lean();

  if (!role) {
    throw new Error("ASSIGNED_ROLE_NOT_FOUND_OR_INACTIVE");
  }

  const { menuIds, menus } = await resolveRoleMenus(role);

  return {
    assignment,
    role,
    primaryRoleId,
    menuIds,
    menus,
    source: "privilege_assignment",
  };
};

// --------------------------------------------------
// Resolve an admin's default eligible assignment
// --------------------------------------------------
export const resolveDefaultAssignment = async (adminId) => {
  const assignments = await getEligibleAssignments(adminId);

  const defaultAssignments = assignments.filter(
    (assignment) => Number(assignment.is_default) === 1
  );

  if (defaultAssignments.length === 0) {
    throw new Error("DEFAULT_ASSIGNMENT_NOT_FOUND");
  }

  if (defaultAssignments.length > 1) {
    throw new Error("MULTIPLE_DEFAULT_ASSIGNMENTS");
  }

  return resolveAssignment(adminId, defaultAssignments[0].id);
};

// --------------------------------------------------
// Resolve the admin's primary role from tbl_admin.
//
// This matches the original CMS primary-role behavior.
// Used only when no eligible default assignment exists.
// --------------------------------------------------
export const resolvePrimaryRole = async (adminId) => {
  const numericAdminId = Number(adminId);

  if (!Number.isInteger(numericAdminId) || numericAdminId < 1) {
    throw new Error("INVALID_ADMIN_ID");
  }

  const admin = await Admin.findOne({
    admin_id: numericAdminId,
    admin_status: 1,
  })
    .select("admin_id admin_upm_id")
    .lean();

  if (!admin) {
    throw new Error("ADMIN_NOT_FOUND_OR_INACTIVE");
  }

  const roleId = Number(admin.admin_upm_id);

  if (!Number.isInteger(roleId) || roleId < 1) {
    throw new Error("PRIMARY_ROLE_NOT_CONFIGURED");
  }

  const role = await Role.findOne({
    id: roleId,
    isdelete: 0,
  }).lean();

  if (!role) {
    throw new Error("PRIMARY_ROLE_NOT_FOUND_OR_INACTIVE");
  }

  const { menuIds, menus } = await resolveRoleMenus(role);

  return {
    assignment: null,
    role,
    primaryRoleId: roleId,
    menuIds,
    menus,
    source: "primary_role",
  };
};
