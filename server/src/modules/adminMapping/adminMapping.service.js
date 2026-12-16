
import Admin from "../admin/admin.model.js";
import Role from "../role/role.model.js";
import PrivilegeAssignment from "../privilegeAssignment/privilegeAssignment.model.js";
import Designation from "./designation.model.js";
import AdminDetail from "./adminDetail.model.js";
import Department from "./department.model.js";

const SUPER_ADMIN = 1;
const ADMIN_ROLE = 2;
const CMS_USER = 3;

const getDefaultAssignments = async (adminIds) => {
  return PrivilegeAssignment.find({
    fk_admin_id: { $in: adminIds },
    status: 1,
    is_delete: 0,
    is_default: 1,
  }).lean();
};

export const getAdministratorListing = async ({
  currentRoleId,
  roleFilter,
  statusFilter,
  circleFilter,
  divisionFilter,
  page = 1,
  limit = 10,
}) => {
  const roleId = Number(currentRoleId);

  if (![SUPER_ADMIN, ADMIN_ROLE].includes(roleId)) {
    throw new Error("ADMIN_MAPPING_ACCESS_DENIED");
  }

  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));

  const adminQuery = {};

  if (
    statusFilter !== "" &&
    statusFilter !== null &&
    statusFilter !== undefined
  ) {
    const status = Number(statusFilter);

    if (![0, 1].includes(status)) {
      throw new Error("INVALID_ADMIN_STATUS_FILTER");
    }

    adminQuery.admin_status = status;
  }

  const admins = await Admin.find(adminQuery)
    .sort({ admin_id: -1 })
    .lean();

  if (!admins.length) {
    return {
      records: [],
      pagination: {
        page: pageNumber,
        limit: pageSize,
        totalRecords: 0,
        totalPages: 0,
      },
    };
  }

  const adminIds = admins.map((admin) => admin.admin_id);

  const [assignments, designations, details] = await Promise.all([
    getDefaultAssignments(adminIds),
    Designation.find().lean(),
    AdminDetail.find({ fk_admin_id: { $in: adminIds } }).lean(),
  ]);

  const assignmentByAdmin = new Map();

  for (const assignment of assignments) {
    assignmentByAdmin.set(
      Number(assignment.fk_admin_id),
      assignment
    );
  }

  const roleIds = [
    ...new Set(assignments.map((a) => Number(a.fk_upm_id))),
  ];

  const roles = await Role.find({
    id: { $in: roleIds },
    isdelete: 0,
  }).lean();

  const roleById = new Map(
    roles.map((role) => [Number(role.id), role])
  );

  const designationById = new Map(
    designations.map((designation) => [
      Number(designation.designation_id),
      designation,
    ])
  );

  const detailByAdmin = new Map();

  for (const detail of details) {
    detailByAdmin.set(
      Number(detail.fk_admin_id),
      detail
    );
  }

  const adminById = new Map(
    admins.map((admin) => [
      Number(admin.admin_id),
      admin,
    ])
  );

  let records = admins.map((admin) => {
    const assignment = assignmentByAdmin.get(
      Number(admin.admin_id)
    );

    const role = assignment
      ? roleById.get(Number(assignment.fk_upm_id))
      : null;

    const detail =
      detailByAdmin.get(Number(admin.admin_id)) || null;

    const designation =
      designationById.get(Number(admin.admin_designation)) || null;

    const creator =
      adminById.get(Number(admin.admin_added_by)) || null;

    const editor =
      adminById.get(Number(admin.admin_edit_by)) || null;

    return {
      admin_id: admin.admin_id,
      admin_username: admin.admin_username,
      admin_fname: admin.admin_fname,
      admin_lname: admin.admin_lname,
      admin_name: `${admin.admin_fname || ""} ${admin.admin_lname || ""}`.trim(),
      admin_status: admin.admin_status,
      admin_designation: admin.admin_designation,
      designation_name: designation?.designation_name || "",
      role_id: role?.id ?? assignment?.fk_upm_id ?? null,
      upm_name: role?.upm_name || "",
      assignment_id: assignment?.id ?? null,
      circle_id: assignment?.fk_circle_id ?? null,
      division_id: assignment?.fk_division_id ?? null,
      sub_division_id: assignment?.fk_sub_division_id ?? null,
      depot_id: assignment?.fk_depot_id ?? null,
      beat_id: assignment?.fk_beat_id ?? null,
      employee_id: detail?.employee_id || "",
      alternate_mobile_no: detail?.alternate_mobile_no || "",
      alternate_email: detail?.alternate_email || "",
      additional_charge: detail?.additional_charge || "",
      admin_added_by: admin.admin_added_by ?? 0,
      admin_name_added_by: creator
        ? `${creator.admin_fname || ""} ${creator.admin_lname || ""}`.trim()
        : "",
      admin_edit_by: admin.admin_edit_by ?? 0,
      edited_name: editor
        ? `${editor.admin_fname || ""} ${editor.admin_lname || ""}`.trim()
        : "",
      admin_edit_date: admin.admin_edit_date ?? null,
    };
  });

  // --------------------------------------------------
  // RECORD VISIBILITY
  // --------------------------------------------------
  // Super Admin can view all administrator records,
  // regardless of the assigned role.
  //
  // Administrator retains the existing restriction:
  // only CMS User records are visible.
  //
  // This change does not expand create, edit, delete,
  // role assignment, or privilege assignment permissions.

  if (roleId === ADMIN_ROLE) {
    records = records.filter(
      (record) => Number(record.role_id) === CMS_USER
    );
  }

  // --------------------------------------------------
  // ROLE FILTER
  // --------------------------------------------------

  if (
    roleFilter !== "" &&
    roleFilter !== null &&
    roleFilter !== undefined
  ) {
    const selectedRole = Number(roleFilter);

    records = records.filter(
      (record) => Number(record.role_id) === selectedRole
    );
  }

  // --------------------------------------------------
  // CIRCLE FILTER
  // --------------------------------------------------

  if (
    circleFilter !== "" &&
    circleFilter !== null &&
    circleFilter !== undefined
  ) {
    const selectedCircle = Number(circleFilter);

    records = records.filter(
      (record) => Number(record.circle_id) === selectedCircle
    );
  }

  // --------------------------------------------------
  // DIVISION FILTER
  // --------------------------------------------------

  if (
    divisionFilter !== "" &&
    divisionFilter !== null &&
    divisionFilter !== undefined
  ) {
    const selectedDivision = Number(divisionFilter);

    records = records.filter(
      (record) => Number(record.division_id) === selectedDivision
    );
  }

  records.sort(
    (a, b) => Number(b.admin_id) - Number(a.admin_id)
  );

  const totalRecords = records.length;
  const startIndex = (pageNumber - 1) * pageSize;
  const paginatedRecords = records.slice(
    startIndex,
    startIndex + pageSize
  );

  return {
    records: paginatedRecords,
    pagination: {
      page: pageNumber,
      limit: pageSize,
      totalRecords,
      totalPages: Math.ceil(totalRecords / pageSize),
    },
  };
};

// --------------------------------------------------
// DESIGNATIONS BY ROLE
// --------------------------------------------------

export const getDesignationsByRole = async ({
  currentRoleId,
  selectedRoleId,
}) => {
  const loggedInRoleId = Number(currentRoleId);
  const roleId = Number(selectedRoleId);

  if (![SUPER_ADMIN, ADMIN_ROLE].includes(loggedInRoleId)) {
    throw new Error("USER_CREATION_ACCESS_DENIED");
  }

  if (!Number.isInteger(roleId) || roleId <= 0) {
    throw new Error("INVALID_DESIGNATION_ROLE");
  }

  // Preserve the original CodeIgniter role-creation restrictions.
  const allowedRoles =
    loggedInRoleId === SUPER_ADMIN
      ? [ADMIN_ROLE, CMS_USER]
      : [CMS_USER, 4, 5, 6];

  if (!allowedRoles.includes(roleId)) {
    throw new Error("USER_ROLE_NOT_ALLOWED");
  }

  const role = await Role.findOne({
    id: roleId,
    isdelete: 0,
  }).lean();

  if (!role) {
    throw new Error("USER_ROLE_NOT_FOUND");
  }

  const designations = await Designation.find({
    upm_id: roleId,
    designation_status: 1,
  })
    .select({
      _id: 0,
      designation_id: 1,
      designation_name: 1,
      upm_id: 1,
    })
    .sort({ designation_id: 1 })
    .lean();

  return designations;
};

// --------------------------------------------------
// DEPARTMENTS FOR USER CREATION
// --------------------------------------------------

export const getDepartmentsForUserCreation = async ({
  currentRoleId,
}) => {
  const loggedInRoleId = Number(currentRoleId);

  // Only Administrator can create Department-level users.
  if (loggedInRoleId !== ADMIN_ROLE) {
    throw new Error("DEPARTMENT_ACCESS_DENIED");
  }

  const departments = await Department.find({
    department_status: 1,
    is_delete: "0",
  })
    .select({
      _id: 0,
      department_id: 1,
      department_name: 1,
      department_name_hi: 1,
      sector_id: 1,
    })
    .sort({ department_name: 1 })
    .lean();

  return departments;
};
