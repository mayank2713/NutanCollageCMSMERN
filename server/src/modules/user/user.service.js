
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import Counter from "../menu/counter.model.js";

import Admin from "../admin/admin.model.js";
import AdminDetail from "../adminMapping/adminDetail.model.js";
import Designation from "../adminMapping/designation.model.js";
import Department from "../adminMapping/department.model.js";
import Role from "../role/role.model.js";
import PrivilegeAssignment from "../privilegeAssignment/privilegeAssignment.model.js";
import UserHistory from "./userHistory.model.js";

import { getNextSequence } from "../../utils/counter.util.js";

const USER_ROLE_OPTIONS = {
  1: [2, 3],
  2: [3, 4, 5, 6],
};

function getAllowedUserRoles(currentRoleId) {
  const roleId = Number(currentRoleId);

  if (!Number.isInteger(roleId) || roleId < 1) {
    throw new Error("Invalid active role.");
  }

  if (USER_ROLE_OPTIONS[roleId]) {
    return USER_ROLE_OPTIONS[roleId];
  }

  return null;
}

// -----------------------------------------------------------------------------
// ADD USER VALIDATION
// -----------------------------------------------------------------------------

function validateUserCreationPayload(payload = {}) {
  const fname = String(payload.fname ?? "").trim();
  const lname = String(payload.lname ?? "").trim();
  const email = String(payload.email ?? "").trim().toLowerCase();
  const mobile = String(payload.mob ?? "").trim();
  const designationId = Number(payload.designation);
  const roleId = Number(payload.pid);

  const employeeId = String(payload.eid ?? "").trim();
  const departmentId = payload.department
    ? Number(payload.department)
    : null;

  if (!fname || fname.length > 60 || !/^[a-zA-Z ]+$/.test(fname)) {
    throw new Error(
      "First name is required and must contain only letters and spaces (maximum 60 characters)."
    );
  }

  if (!lname || lname.length > 60 || !/^[a-zA-Z ]+$/.test(lname)) {
    throw new Error(
      "Last name is required and must contain only letters and spaces (maximum 60 characters)."
    );
  }

  if (
    !email ||
    email.length > 60 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error(
      "Please enter a valid email address (maximum 60 characters)."
    );
  }

  if (!/^[0-9]{10}$/.test(mobile)) {
    throw new Error("Mobile number must contain exactly 10 digits.");
  }

  if (!Number.isInteger(roleId) || roleId < 1) {
    throw new Error("Please select a valid role.");
  }

  if (!Number.isInteger(designationId) || designationId < 1) {
    throw new Error("Please select a valid designation.");
  }

  if (
    employeeId.length > 60 ||
    (employeeId && !/^[a-zA-Z0-9 ]+$/.test(employeeId))
  ) {
    throw new Error(
      "Employee ID must contain only letters, numbers and spaces (maximum 60 characters)."
    );
  }

  if (
    roleId === 4 &&
    (!Number.isInteger(departmentId) || departmentId < 1)
  ) {
    throw new Error("Please select a department.");
  }

  return {
    fname,
    lname,
    email,
    mobile,
    roleId,
    designationId,
    employeeId,
    departmentId,
  };
}

// -----------------------------------------------------------------------------
// COUNTER INITIALIZATION
// -----------------------------------------------------------------------------

async function initializeAdminIdCounter(session) {
  const highestAdmin = await Admin.findOne(
    {},
    { admin_id: 1 }
  )
    .sort({ admin_id: -1 })
    .session(session)
    .lean();

  const highestExistingId = Number(highestAdmin?.admin_id || 0);

  await Counter.updateOne(
    { _id: "adminId" },
    {
      $max: {
        sequence_value: highestExistingId,
      },
    },
    {
      upsert: true,
      session,
    }
  );
}

// -----------------------------------------------------------------------------
// ADD USER VALIDATION HELPERS
// -----------------------------------------------------------------------------

async function validateDepartment({
  roleId,
  departmentId,
  session,
}) {
  if (Number(roleId) !== 4) {
    return;
  }

  const department = await Department.findOne({
    department_id: departmentId,
    department_status: 1,
    is_delete: "0",
  })
    .session(session)
    .lean();

  if (!department) {
    throw new Error(
      "Selected department is unavailable or inactive."
    );
  }
}

async function validateUserRoleAndDesignation({
  roleId,
  designationId,
  currentRoleId,
  session,
}) {
  const allowedRoles = getAllowedUserRoles(currentRoleId);

  if (allowedRoles && !allowedRoles.includes(roleId)) {
    throw new Error(
      "You are not allowed to create a user with this role."
    );
  }

  const role = await Role.findOne({
    id: roleId,
    isdelete: 0,
  })
    .session(session);

  if (!role) {
    throw new Error(
      "Selected role is unavailable or inactive."
    );
  }

  const designation = await Designation.findOne({
    designation_id: designationId,
    upm_id: roleId,
    designation_status: 1,
  })
    .session(session);

  if (!designation) {
    throw new Error(
      "Selected designation is not active for the selected role."
    );
  }

  return { role, designation };
}

async function validateUserDuplicates({
  email,
  mobile,
  employeeId,
  session,
}) {
  const existingEmail = await Admin.findOne({
    admin_email: email,
  })
    .session(session)
    .lean();

  if (existingEmail) {
    throw new Error(
      "This email address is already registered."
    );
  }

  const existingMobile = await Admin.findOne({
    admin_mobile: mobile,
  })
    .session(session)
    .lean();

  if (existingMobile) {
    throw new Error(
      "This mobile number is already registered."
    );
  }

  if (employeeId) {
    const existingEmployee = await AdminDetail.findOne({
      employee_id: employeeId,
    })
      .session(session)
      .lean();

    if (existingEmployee) {
      throw new Error(
        "This employee ID is already registered."
      );
    }
  }
}

// -----------------------------------------------------------------------------
// USER LISTING
// -----------------------------------------------------------------------------

const USERS_PER_PAGE = 100;

const LIST_ROLE_SCOPE = {
 
  2: [3, 4, 5, 6],
};

function normalizePagination(page = 1) {
  const parsedPage = Number(page);

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    throw new Error("INVALID_PAGE");
  }

  return {
    page: parsedPage,
    limit: USERS_PER_PAGE,
    skip: (parsedPage - 1) * USERS_PER_PAGE,
  };
}

function buildUserFilters({
  currentRoleId,
  roleId,
  status,
}) {
  const currentRole = Number(currentRoleId);

  if (!Number.isInteger(currentRole) || currentRole < 1) {
    throw new Error("INVALID_CURRENT_ROLE");
  }

  const filters = {};

  const allowedRoles = LIST_ROLE_SCOPE[currentRole];

  if (allowedRoles) {
    filters.admin_upm_id = {
      $in: allowedRoles,
    };
  }

  if (
    roleId !== undefined &&
    roleId !== null &&
    roleId !== ""
  ) {
    const selectedRole = Number(roleId);

    if (!Number.isInteger(selectedRole) || selectedRole < 1) {
      throw new Error("INVALID_ROLE_FILTER");
    }

    filters.admin_upm_id = {
      ...(filters.admin_upm_id || {}),
      $eq: selectedRole,
    };
  }

  if (
    status !== undefined &&
    status !== null &&
    status !== ""
  ) {
    const selectedStatus = Number(status);

    if (![0, 1].includes(selectedStatus)) {
      throw new Error("INVALID_STATUS_FILTER");
    }

    filters.admin_status = selectedStatus;
  }

  return filters;
}

export async function getUserList({
  currentRoleId,
  roleId = "",
  status = "",
  page = 1,
}) {
  const pagination = normalizePagination(page);

  const match = buildUserFilters({
    currentRoleId,
    roleId,
    status,
  });

  const pipeline = [
    {
      $match: match,
    },
    {
      $lookup: {
        from: "tbl_user_previlege_master",
        localField: "admin_upm_id",
        foreignField: "id",
        as: "role",
      },
    },
    {
      $unwind: {
        path: "$role",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $lookup: {
        from: "m_designation",
        let: {
          designationId: {
            $convert: {
              input: "$admin_designation",
              to: "int",
              onError: 0,
              onNull: 0,
            },
          },
        },
        pipeline: [
          {
            $match: {
              $expr: {
                $eq: [
                  "$designation_id",
                  "$$designationId",
                ],
              },
            },
          },
          {
            $project: {
              _id: 0,
              designation_name: 1,
            },
          },
        ],
        as: "designation",
      },
    },
    {
      $unwind: {
        path: "$designation",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $lookup: {
        from: "tbl_admin",
        localField: "admin_added_by",
        foreignField: "admin_id",
        as: "creator",
      },
    },
    {
      $unwind: {
        path: "$creator",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $lookup: {
        from: "tbl_admin",
        localField: "admin_edit_by",
        foreignField: "admin_id",
        as: "editor",
      },
    },
    {
      $unwind: {
        path: "$editor",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $project: {
        _id: 0,

        admin_id: 1,
        admin_fname: 1,
        admin_lname: 1,
        admin_username: 1,
        admin_email: 1,
        admin_mobile: 1,
        admin_status: 1,
        admin_upm_id: 1,
        admin_designation: 1,

        admin_add_date: 1,
        admin_added_by: 1,
        admin_edit_date: 1,
        admin_edit_by: 1,

        designation_name: {
          $ifNull: [
            "$designation.designation_name",
            "-",
          ],
        },

        upm_name: {
          $ifNull: [
            "$role.upm_name",
            "-",
          ],
        },

        admin_name: {
          $trim: {
            input: {
              $concat: [
                {
                  $ifNull: [
                    "$creator.admin_fname",
                    "",
                  ],
                },
                " ",
                {
                  $ifNull: [
                    "$creator.admin_lname",
                    "",
                  ],
                },
              ],
            },
          },
        },

        edited_name: {
          $trim: {
            input: {
              $concat: [
                {
                  $ifNull: [
                    "$editor.admin_fname",
                    "",
                  ],
                },
                " ",
                {
                  $ifNull: [
                    "$editor.admin_lname",
                    "",
                  ],
                },
              ],
            },
          },
        },
      },
    },
    {
      $sort: {
        admin_id: -1,
      },
    },
    {
      $facet: {
        records: [
          {
            $skip: pagination.skip,
          },
          {
            $limit: pagination.limit,
          },
        ],
        count: [
          {
            $count: "total",
          },
        ],
      },
    },
  ];

  const [result] = await Admin.aggregate(pipeline);

  const records = result?.records || [];
  const totalRecords = result?.count?.[0]?.total || 0;

  return {
    records,
    pagination: {
      currentPage: pagination.page,
      perPage: USERS_PER_PAGE,
      totalRecords,
      totalPages: Math.ceil(
        totalRecords / USERS_PER_PAGE
      ),
    },
  };
}

// -----------------------------------------------------------------------------
// CREATE USER
// -----------------------------------------------------------------------------

export async function createUser({
  payload,
  currentRoleId,
  createdBy,
}) {
  const user = validateUserCreationPayload(payload);

  const actorId = Number(createdBy);

  if (!Number.isInteger(actorId) || actorId < 1) {
    throw new Error(
      "Invalid user creating administrator."
    );
  }

  const allowedRoles = getAllowedUserRoles(currentRoleId);

  if (
    allowedRoles &&
    !allowedRoles.includes(user.roleId)
  ) {
    throw new Error(
      "You are not allowed to create a user with this role."
    );
  }

  const session = await mongoose.startSession();

  let createdUser = null;

  try {
    await session.withTransaction(async () => {
      await validateUserRoleAndDesignation({
        roleId: user.roleId,
        designationId: user.designationId,
        currentRoleId,
        session,
      });

      await validateDepartment({
        roleId: user.roleId,
        departmentId: user.departmentId,
        session,
      });

      await validateUserDuplicates({
        email: user.email,
        mobile: user.mobile,
        employeeId: user.employeeId,
        session,
      });

      const roleAssignmentFilter = {
        fk_upm_id: user.roleId,
        status: 1,
      };

      if (user.roleId === 4) {
        roleAssignmentFilter.fk_department_id =
          user.departmentId;
      }

      const existingAssignment =
        await PrivilegeAssignment.findOne(
          roleAssignmentFilter
        )
          .session(session)
          .lean();

      if (existingAssignment) {
        throw new Error(
          "This role is already assigned to another active user. Deactivate the existing assignment first."
        );
      }

      await initializeAdminIdCounter(session);

      const adminId = await getNextSequence(
        "adminId",
        session
      );

      const highestAssignment =
        await PrivilegeAssignment.findOne(
          {},
          { id: 1 }
        )
          .sort({ id: -1 })
          .session(session)
          .lean();

      await Counter.updateOne(
        { _id: "privilegeAssignmentId" },
        {
          $max: {
            sequence_value: Number(
              highestAssignment?.id || 0
            ),
          },
        },
        {
          upsert: true,
          session,
        }
      );

      const assignmentId = await getNextSequence(
        "privilegeAssignmentId",
        session
      );

      let username;
      let usernameExists = true;

      while (usernameExists) {
        const randomPart = crypto
          .randomInt(1111, 10000)
          .toString();

        const datePart = new Date()
          .toLocaleDateString("en-GB", {
            month: "2-digit",
            year: "2-digit",
          })
          .replace("/", "");

        username = `${randomPart}${datePart}`;

        usernameExists = Boolean(
          await Admin.findOne({
            admin_username: username,
          })
            .session(session)
            .lean()
        );
      }

      const temporaryPassword =
        `${crypto.randomBytes(8).toString("hex")}Aa1!`;

      const passwordHash = await bcrypt.hash(
        temporaryPassword,
        12
      );

      const now = new Date();

      await Admin.create(
        [
          {
            admin_id: adminId,
            admin_username: username,

            admin_fname: user.fname
              .toLowerCase()
              .replace(
                /\b\w/g,
                (char) => char.toUpperCase()
              ),

            admin_lname: user.lname
              .toLowerCase()
              .replace(
                /\b\w/g,
                (char) => char.toUpperCase()
              ),

            admin_designation: user.designationId,
            admin_email: user.email,
            admin_mobile: user.mobile,
            admin_upm_id: user.roleId,

            admin_password: null,
            password_hash: passwordHash,
            password_updated_at: now,
            last_update_password_date: now,

            admin_add_date: now,
            admin_added_by: actorId,
            admin_status: 1,
            is_new_user: 0,
            auth_token_version: 0,
          },
        ],
        { session }
      );

      if (user.roleId === 4) {
        const highestAdminDetail =
          await AdminDetail.findOne(
            {},
            { admin_user_detail_id: 1 }
          )
            .sort({
              admin_user_detail_id: -1,
            })
            .session(session)
            .lean();

        await Counter.updateOne(
          { _id: "adminUserDetailId" },
          {
            $max: {
              sequence_value: Math.max(
                216,
                Number(
                  highestAdminDetail?.admin_user_detail_id || 0
                )
              ),
            },
          },
          {
            upsert: true,
            session,
          }
        );

        const adminUserDetailId =
          await getNextSequence(
            "adminUserDetailId",
            session
          );

        await AdminDetail.create(
          [
            {
              admin_user_detail_id: adminUserDetailId,
              fk_admin_id: adminId,
              fk_department_id: user.departmentId,
              employee_id: user.employeeId || null,
              created_by: actorId,
              created_date: now,
              status: 1,
            },
          ],
          { session }
        );
      }

      await PrivilegeAssignment.create(
        [
          {
            id: assignmentId,
            fk_admin_id: adminId,

            fk_department_id:
              user.roleId === 4
                ? user.departmentId
                : 0,

            fk_designation_id: user.designationId,
            fk_upm_id: user.roleId,

            added_by: actorId,
            added_date: now,
            edit_by: actorId,
            edit_date: now,

            status: 1,
            is_default: 1,
            is_delete: 0,
          },
        ],
        { session }
      );

      createdUser = {
        admin_id: adminId,
        admin_username: username,
        admin_fname: user.fname,
        admin_lname: user.lname,
        admin_email: user.email,
        admin_mobile: user.mobile,
        admin_upm_id: user.roleId,
        admin_designation: user.designationId,
        admin_status: 1,
        temporaryPassword,
      };
    });

    return createdUser;
  } finally {
    await session.endSession();
  }
}

// -----------------------------------------------------------------------------
// EDIT USER
// -----------------------------------------------------------------------------

function normalizeEditUserId(adminId) {
  const parsed = Number(adminId);

  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new Error("Invalid user ID.");
  }

  return parsed;
}

function validateEditUserPayload(payload = {}) {
  const fname = String(payload.fname ?? "").trim();
  const lname = String(payload.lname ?? "").trim();
  const email = String(payload.email ?? "").trim().toLowerCase();
  const mobile = String(payload.mob ?? "").trim();

  const roleId = Number(payload.pid);
  const designationId = Number(payload.designation);

  const hasStatus =
    Object.prototype.hasOwnProperty.call(
      payload,
      "status"
    ) &&
    payload.status !== "" &&
    payload.status !== null &&
    payload.status !== undefined;

  const status = hasStatus
    ? Number(payload.status)
    : undefined;

  const departmentId =
    payload.department === "" ||
    payload.department === null ||
    payload.department === undefined
      ? null
      : Number(payload.department);

  if (
    !fname ||
    fname.length > 60 ||
    !/^[a-zA-Z0-9 ]+$/.test(fname)
  ) {
    throw new Error(
      "First name is required and must contain only letters, numbers and spaces (maximum 60 characters)."
    );
  }

  if (
    !lname ||
    lname.length > 60 ||
    !/^[a-zA-Z0-9 ]+$/.test(lname)
  ) {
    throw new Error(
      "Last name is required and must contain only letters, numbers and spaces (maximum 60 characters)."
    );
  }

  if (
    !email ||
    email.length > 60 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error(
      "Please enter a valid email address (maximum 60 characters)."
    );
  }

  if (!/^[0-9]{10}$/.test(mobile)) {
    throw new Error(
      "Mobile number must contain exactly 10 digits."
    );
  }

  if (!Number.isInteger(roleId) || roleId < 1) {
    throw new Error("Please select a valid role.");
  }

  if (
    !Number.isInteger(designationId) ||
    designationId < 1
  ) {
    throw new Error(
      "Please select a valid designation."
    );
  }

  if (hasStatus && ![0, 1].includes(status)) {
    throw new Error(
      "Please select a valid user status."
    );
  }

  if (
    roleId === 4 &&
    (!Number.isInteger(departmentId) || departmentId < 1)
  ) {
    throw new Error("Please select a department.");
  }

  const isTransfer =
    Number(payload.is_transfer ?? 0) === 1;

  const employeeIdText =
    String(payload.eid ?? "").trim();

  let employeeId = 0;

  if (isTransfer && employeeIdText !== "") {
    if (
      !/^\d+$/.test(employeeIdText) ||
      !Number.isSafeInteger(Number(employeeIdText))
    ) {
      throw new Error(
        "Employee ID must be a valid number for transfer history."
      );
    }

    employeeId = Number(employeeIdText);
  }

  const alternateMobile =
    String(payload.alternate_mob ?? "").trim();

  const alternateEmail =
    String(payload.alternate_emailid ?? "")
      .trim()
      .toLowerCase();

  const additionalCharge =
    String(payload.add_charge ?? "").trim();

  const transferRemark =
    String(payload.transfer_remark ?? "")
      .trim()
      .toLowerCase();

  if (isTransfer && alternateMobile.length > 13) {
    throw new Error(
      "Alternate mobile number cannot exceed 13 characters."
    );
  }

  if (isTransfer && alternateEmail.length > 64) {
    throw new Error(
      "Alternate email cannot exceed 64 characters."
    );
  }

  if (isTransfer && additionalCharge.length > 64) {
    throw new Error(
      "Additional charge cannot exceed 64 characters."
    );
  }

  if (isTransfer && transferRemark.length > 300) {
    throw new Error(
      "Transfer remark cannot exceed 300 characters."
    );
  }

  return {
    fname,
    lname,
    email,
    mobile,
    roleId,
    designationId,
    hasStatus,
    status,
    departmentId,
    isTransfer,
    employeeId,
    alternateMobile,
    alternateEmail,
    additionalCharge,
    transferRemark,
  };
}

function assertEditRoleAllowed(
  currentRoleId,
  selectedRoleId
) {
  const currentRole = Number(currentRoleId);
  const selectedRole = Number(selectedRoleId);

  if (
    !Number.isInteger(currentRole) ||
    currentRole < 1
  ) {
    throw new Error("Invalid active role.");
  }

  if (
    currentRole === 1 &&
    ![2, 3].includes(selectedRole)
  ) {
    throw new Error(
      "You are not allowed to assign this role."
    );
  }

  if (
    currentRole === 2 &&
    ![3, 4, 5, 6].includes(selectedRole)
  ) {
    throw new Error(
      "You are not allowed to assign this role."
    );
  }

  if (
    ![1, 2].includes(currentRole) &&
    selectedRole === 2
  ) {
    throw new Error(
      "You are not allowed to assign the Administrator role."
    );
  }
}

function titleCaseName(value) {
  return String(value)
    .toLowerCase()
    .replace(
      /\b\w/g,
      (character) => character.toUpperCase()
    );
}

function optionalHistoryText(
  value,
  maxLength,
  fieldName
) {
  const normalized = String(value ?? "").trim();

  if (normalized.length > maxLength) {
    throw new Error(
      `${fieldName} cannot exceed ${maxLength} characters.`
    );
  }

  return normalized || null;
}

// -----------------------------------------------------------------------------
// GET SINGLE USER
// -----------------------------------------------------------------------------

export async function getUserById({
  adminId,
  currentRoleId,
}) {
  const id = normalizeEditUserId(adminId);

  if (
    !Number.isInteger(Number(currentRoleId)) ||
    Number(currentRoleId) < 1
  ) {
    throw new Error("Invalid active role.");
  }

  const admin = await Admin.findOne({
    admin_id: id,
  }).lean();

  if (!admin) {
    throw new Error("User record not found.");
  }

  const [
    adminDetail,
    role,
    designation,
    activeHistory,
  ] = await Promise.all([
    AdminDetail.findOne({
      fk_admin_id: id,
    }).lean(),

    Role.findOne({
      id: Number(admin.admin_upm_id),
    }).lean(),

    Designation.findOne({
      designation_id: Number(admin.admin_designation),
    }).lean(),

    UserHistory.findOne({
      fk_admin_id: id,
      status: 1,
    })
      .sort({
        admin_user_history_id: -1,
      })
      .lean(),
  ]);

  let department = null;

  if (adminDetail?.fk_department_id) {
    department = await Department.findOne({
      department_id: Number(
        adminDetail.fk_department_id
      ),
    }).lean();
  }


  return {
    // Safe administrator fields required by User Management.
    admin_id: admin.admin_id,
    admin_username: admin.admin_username,
    admin_fname: admin.admin_fname,
    admin_lname: admin.admin_lname,
    admin_designation: admin.admin_designation,
    admin_email: admin.admin_email ?? "",
    admin_mobile: admin.admin_mobile ?? "",
    admin_upm_id: admin.admin_upm_id,
    admin_status: admin.admin_status,
    admin_image: admin.admin_image ?? "",
    is_new_user: admin.is_new_user ?? 0,
    is_transfer: admin.is_transfer ?? 0,

    // Role and designation details.
    upm_name: role?.upm_name ?? "-",

    designation_id:
      designation?.designation_id ??
      admin.admin_designation,

    designation_name:
      designation?.designation_name ?? "-",

    // Department details.
    employee_id:
      adminDetail?.employee_id ?? null,

    alternate_mobile_no:
      adminDetail?.alternate_mobile_no ?? null,

    alternate_email:
      adminDetail?.alternate_email ?? null,

    additional_charge:
      adminDetail?.additional_charge ?? null,

    fk_department_id:
      adminDetail?.fk_department_id ?? null,

    department_name:
      department?.department_name ?? "-",

    department_detail_status:
      adminDetail?.status ?? null,

    // Active transfer information.
    transferDetails: activeHistory
      ? {
          admin_user_history_id:
            activeHistory.admin_user_history_id,

          remark: activeHistory.remark ?? "",

          transfer_date:

            activeHistory.transfer_date ?? null,
        }
      : null,
  };
  

  

}

// -----------------------------------------------------------------------------
// GET USER TRANSFER HISTORY
// -----------------------------------------------------------------------------

export async function getUserHistory({
  adminId,
  currentRoleId,
}) {
  const id = normalizeEditUserId(adminId);
  const roleId = Number(currentRoleId);

  if (!Number.isInteger(roleId) || roleId < 1) {
    throw new Error("Invalid active role.");
  }

  const admin = await Admin.findOne({
    admin_id: id,
  })
    .select({
      admin_id: 1,
      admin_email: 1,
      admin_mobile: 1,
      admin_designation: 1,
      admin_upm_id: 1,
    })
    .lean();

  if (!admin) {
    throw new Error("User record not found.");
  }

  const [historyRecords, designation, role] = await Promise.all([
    UserHistory.find({
      fk_admin_id: id,
    })
      .sort({
        admin_user_history_id: -1,
      })
      .lean(),

    Designation.findOne({
      designation_id: Number(admin.admin_designation),
    }).lean(),

    Role.findOne({
      id: Number(admin.admin_upm_id),
    }).lean(),
  ]);

  return historyRecords.map((record) => ({
    admin_user_history_id: record.admin_user_history_id,

    fname: record.fname ?? "",
    lname: record.lname ?? "",

    designation_name: designation?.designation_name ?? "-",

    admin_email: admin.admin_email ?? "",
    admin_mobile: admin.admin_mobile ?? "",

    employee_id: record.employee_id ?? null,
    alternate_email: record.alternate_email ?? null,
    alternate_mobile_no: record.alternate_mobile_no ?? null,
    additional_charge: record.additional_charge ?? null,

    upm_name: role?.upm_name ?? "-",

    remark: record.remark ?? "",
    transfer_date: record.transfer_date ?? null,

    updated_by_name: record.updated_by_name ?? "",

    created_date: record.created_date ?? null,
    update_date: record.update_date ?? null,

    status: record.status ?? 0,
  }));
}


// -----------------------------------------------------------------------------
// EDIT USER VALIDATION HELPERS
// -----------------------------------------------------------------------------

async function validateEditRoleAndDesignation({
  roleId,
  designationId,
  session,
}) {
  const role = await Role.findOne({
    id: roleId,
    isdelete: 0,
  })
    .session(session)
    .lean();

  if (!role) {
    throw new Error(
      "Selected role is unavailable or inactive."
    );
  }

  // Original Edit form loads all active designations initially.
  const designation = await Designation.findOne({
    designation_id: designationId,
    designation_status: 1,
  })
    .session(session)
    .lean();

  if (!designation) {
    throw new Error(
      "Selected designation is unavailable or inactive."
    );
  }
}

async function validateEditDepartment({
  roleId,
  departmentId,
  session,
}) {
  if (Number(roleId) !== 4) {
    return;
  }

  const department = await Department.findOne({
    department_id: departmentId,
    department_status: 1,
    is_delete: "0",
  })
    .session(session)
    .lean();

  if (!department) {
    throw new Error(
      "Selected department is unavailable or inactive."
    );
  }
}

async function validateEditDuplicates({
  adminId,
  email,
  mobile,
  session,
}) {
  const duplicateEmail = await Admin.findOne({
    admin_id: {
      $ne: adminId,
    },
    admin_email: email,
  })
    .session(session)
    .lean();

  if (duplicateEmail) {
    throw new Error(
      "This email address is already registered."
    );
  }

  const duplicateMobile = await Admin.findOne({
    admin_id: {
      $ne: adminId,
    },
    admin_mobile: mobile,
  })
    .session(session)
    .lean();

  if (duplicateMobile) {
    throw new Error(
      "This mobile number is already registered."
    );
  }
}

async function validateDepartmentUserConflict({
  adminId,
  roleId,
  departmentId,
  session,
}) {
  if (Number(roleId) !== 4) {
    return;
  }

  const departmentUsers = await AdminDetail.find({
    fk_admin_id: {
      $ne: adminId,
    },
    fk_department_id: departmentId,
    status: 1,
  })
    .select({
      fk_admin_id: 1,
      _id: 0,
    })
    .session(session)
    .lean();

  const otherAdminIds = departmentUsers.map(
    (item) => Number(item.fk_admin_id)
  );

  if (otherAdminIds.length === 0) {
    return;
  }

  const existingDepartmentUser = await Admin.findOne({
    admin_id: {
      $in: otherAdminIds,
    },
    admin_upm_id: roleId,
  })
    .session(session)
    .lean();

  if (existingDepartmentUser) {
    throw new Error(
      "Sorry! User already exists for this department with this privilege."
    );
  }
}

async function validateReactivationRoleConflict({
  adminId,
  roleId,
  departmentId,
  currentStatus,
  nextStatus,
  session,
}) {
  if (
    Number(currentStatus) === Number(nextStatus) ||
    Number(nextStatus) !== 1
  ) {
    return;
  }

  const filter = {
    fk_admin_id: {
      $ne: adminId,
    },
    fk_upm_id: roleId,
    status: 1,
  };

  if (Number(roleId) === 4) {
    filter.fk_department_id = departmentId;
  }

  const existingAssignment =
    await PrivilegeAssignment.findOne(filter)
      .session(session)
      .lean();

  if (existingAssignment) {
    throw new Error(
      "User role already assigned to another user. Please deactivate this role first."
    );
  }
}

// -----------------------------------------------------------------------------
// USER TRANSFER HISTORY
// -----------------------------------------------------------------------------

async function initializeUserHistoryCounter(session) {
  const highestHistory = await UserHistory.findOne(
    {},
    {
      admin_user_history_id: 1,
    }
  )
    .sort({
      admin_user_history_id: -1,
    })
    .session(session)
    .lean();

  // Original SQL AUTO_INCREMENT starts at 3.
  await Counter.updateOne(
    {
      _id: "adminUserHistoryId",
    },
    {
      $max: {
        sequence_value: Math.max(
          2,
          Number(
            highestHistory?.admin_user_history_id || 0
          )
        ),
      },
    },
    {
      upsert: true,
      session,
    }
  );
}

async function applyTransferHistory({
  adminId,
  actorId,
  actorName,
  user,
  now,
  session,
}) {
  const latestHistory = await UserHistory.findOne({
    fk_admin_id: adminId,
  })
    .sort({
      admin_user_history_id: -1,
    })
    .session(session)
    .lean();

  // Corrected original bug:
  // only this administrator's records are deactivated.
  await UserHistory.updateMany(
    {
      fk_admin_id: adminId,
    },
    {
      $set: {
        status: 0,
      },
    },
    {
      session,
    }
  );

  const historyData = {
    fname: user.fname,
    lname: user.lname,
    fk_admin_id: adminId,
    employee_id: user.employeeId,

    alternate_email: optionalHistoryText(
      user.alternateEmail,
      64,
      "Alternate email"
    ),

    alternate_mobile_no:
      user.alternateMobile,

    additional_charge: optionalHistoryText(
      user.additionalCharge,
      64,
      "Additional charge"
    ),

    updated_by_name: actorName || null,
    transfer_date: now,

    remark: optionalHistoryText(
      user.transferRemark,
      300,
      "Transfer remark"
    ),

    status: 1,
  };

  if (!latestHistory) {
    await initializeUserHistoryCounter(session);

    const historyId = await getNextSequence(
      "adminUserHistoryId",
      session
    );

    await UserHistory.create(
      [
        {
          admin_user_history_id: historyId,
          ...historyData,

          created_by: actorId,
          updated_by: actorId,

          created_date: now,
          update_date: null,
        },
      ],
      {
        session,
      }
    );

    return;
  }

  await UserHistory.updateOne(
    {
      admin_user_history_id:
        latestHistory.admin_user_history_id,

      fk_admin_id: adminId,
    },
    {
      $set: {
        ...historyData,
        updated_by: actorId,
        update_date: now,
      },
    },
    {
      session,
    }
  );
}

// -----------------------------------------------------------------------------
// UPDATE USER
// -----------------------------------------------------------------------------

export async function updateUser({
  adminId,
  payload,
  currentRoleId,
  updatedBy,
}) {
  const id = normalizeEditUserId(adminId);

  const user = validateEditUserPayload(payload);

  const actorId = Number(updatedBy);

  if (!Number.isSafeInteger(actorId) || actorId < 1) {
    throw new Error(
      "Invalid administrator performing this update."
    );
  }

  assertEditRoleAllowed(
    currentRoleId,
    user.roleId
  );

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const existingAdmin = await Admin.findOne({
        admin_id: id,
      })
        .session(session)
        .lean();

      if (!existingAdmin) {
        throw new Error("User record not found.");
      }

      await validateEditRoleAndDesignation({
        roleId: user.roleId,
        designationId: user.designationId,
        session,
      });

      await validateEditDepartment({
        roleId: user.roleId,
        departmentId: user.departmentId,
        session,
      });

      await validateEditDuplicates({
        adminId: id,
        email: user.email,
        mobile: user.mobile,
        session,
      });

      await validateDepartmentUserConflict({
        adminId: id,
        roleId: user.roleId,
        departmentId: user.departmentId,
        session,
      });

      const nextStatus = user.hasStatus
        ? user.status
        : Number(existingAdmin.admin_status);

      await validateReactivationRoleConflict({
        adminId: id,
        roleId: user.roleId,
        departmentId: user.departmentId,
        currentStatus: existingAdmin.admin_status,
        nextStatus,
        session,
      });

      const now = new Date();

      const actor = await Admin.findOne({
        admin_id: actorId,
      })
        .select({
          admin_fname: 1,
          admin_lname: 1,
        })
        .session(session)
        .lean();

      const actorName = [
        actor?.admin_fname,
        actor?.admin_lname,
      ]
        .filter(Boolean)
        .join(" ");

      const adminUpdate = {
        admin_fname: titleCaseName(user.fname),
        admin_lname: titleCaseName(user.lname),

        admin_designation: user.designationId,
        admin_email: user.email,
        admin_upm_id: user.roleId,
        admin_mobile: user.mobile,

        admin_edit_date: now,
        admin_edit_by: actorId,
      };

      if (user.hasStatus) {
        adminUpdate.admin_status = user.status;
      }

      if (user.isTransfer) {
        adminUpdate.is_transfer = 1;
        adminUpdate.is_new_user = 0;
        adminUpdate.admin_image = "";

        await applyTransferHistory({
          adminId: id,
          actorId,
          actorName,
          user,
          now,
          session,
        });
      }

      await Admin.updateOne(
        {
          admin_id: id,
        },
        {
          $set: adminUpdate,
        },
        {
          session,
        }
      );

      // Original CMS behavior:
      // update an existing department-detail record only.
      // Do not insert a missing record during normal editing.
      if (user.roleId === 4) {
        await AdminDetail.updateMany(
          {
            fk_admin_id: id,
          },
          {
            $set: {
              fk_department_id: user.departmentId,

              employee_id:
                String(payload.eid ?? "").trim() || null,

              update_date: now,
              updated_by: actorId,
              status: 1,
            },
          },
          {
            session,
          }
        );
      }

      // Do not rewrite tbl_admin_privilege here.
      // Original UserModel::updateUser() does not do this.
    });

    return await getUserById({
      adminId: id,
      currentRoleId,
    });
  } finally {
    await session.endSession();
  }
}

// -----------------------------------------------------------------------------
// EXPORT ALL FILTERED USERS
// -----------------------------------------------------------------------------

export async function getUserExportList({
  currentRoleId,
  roleId = "",
  status = "",
}) {
  const firstPage = await getUserList({
    currentRoleId,
    roleId,
    status,
    page: 1,
  });

  const records = [...firstPage.records];

  for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
    const result = await getUserList({
      currentRoleId,
      roleId,
      status,
      page,
    });

    records.push(...result.records);
  }

  if (!records.length) return [];

  // Resolve department names using the department IDs stored on tbl_admin.
  const adminIds = records.map((user) => Number(user.admin_id));

  const adminDepartmentRows = await Admin.find(
    { admin_id: { $in: adminIds } },
    { admin_id: 1, department_id: 1, _id: 0 }
  ).lean();

  const departmentIds = [
    ...new Set(
      adminDepartmentRows
        .map((item) => Number(item.department_id))
        .filter((id) => Number.isInteger(id) && id > 0)
    ),
  ];

  const departments = departmentIds.length
    ? await Department.find(
        { department_id: { $in: departmentIds } },
        { department_id: 1, department_name: 1, _id: 0 }
      ).lean()
    : [];

  const departmentById = new Map(
    departments.map((item) => [
      Number(item.department_id),
      item.department_name || "-",
    ])
  );

  const departmentByAdminId = new Map(
    adminDepartmentRows.map((item) => [
      Number(item.admin_id),
      departmentById.get(Number(item.department_id)) || "-",
    ])
  );

  return records.map((user) => ({
    ...user,
    department_name: departmentByAdminId.get(Number(user.admin_id)) || "-",
  }));
}
