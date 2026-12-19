import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "../admin/admin.model.js";
import AdminDetail from "../adminMapping/adminDetail.model.js";
import Department from "../adminMapping/department.model.js";
import Designation from "../adminMapping/designation.model.js";
import Counter from "../menu/counter.model.js";
import UserHistory from "../user/userHistory.model.js";
import { validateNewPassword } from "../auth/passwordReset.service.js";
import { getNextSequence } from "../../utils/counter.util.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\d{10}$/;

function makeValidationError(errors) {
  const error = new Error("Please correct the highlighted fields.");
  error.code = "PROFILE_VALIDATION_ERROR";
  error.fieldErrors = errors;
  return error;
}

export function validateProfilePayload(payload = {}, admin = {}, detail = {}) {
  const errors = {};
  const fname = String(payload.fname ?? "").trim();
  const lname = String(payload.lname ?? "").trim();
  const existingEmail = String(admin.admin_email ?? "").trim();
  const existingMobile = String(admin.admin_mobile ?? "").trim();
  const email = existingEmail || String(payload.email ?? "").trim().toLowerCase();
  const mobile = existingMobile || String(payload.mob ?? "").trim();
  const alternateEmail = Object.hasOwn(payload, "alternate_emailid")
    ? String(payload.alternate_emailid ?? "").trim().toLowerCase()
    : String(detail.alternate_email ?? "").trim();
  const alternateMobile = Object.hasOwn(payload, "alternate_mob")
    ? String(payload.alternate_mob ?? "").trim()
    : String(detail.alternate_mobile_no ?? "").trim();

  if (!fname) {
    errors.fname = "First Name is required.";
  } else if (
    fname.length < 3 ||
    fname.length > 60 ||
    !/^[a-zA-Z0-9 ]+$/.test(fname)
  ) {
    errors.fname =
      "First Name must contain 3 to 60 letters, numbers or spaces.";
  }

  if (!lname) {
    errors.lname = "Last Name is required.";
  } else if (
    lname.length < 3 ||
    lname.length > 60 ||
    !/^[a-zA-Z0-9 ]+$/.test(lname)
  ) {
    errors.lname =
      "Last Name must contain 3 to 60 letters, numbers or spaces.";
  }

  if (!email) {
    errors.email = "Email is required.";
  } else if (email.length > 60 || !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address (maximum 60 characters).";
  }

  if (!mobile) {
    errors.mob = "Mobile is required.";
  } else if (!PHONE_PATTERN.test(mobile)) {
    errors.mob = "Mobile must contain exactly 10 digits.";
  }

  if (
    alternateEmail &&
    (alternateEmail.length > 60 || !EMAIL_PATTERN.test(alternateEmail))
  ) {
    errors.alternate_emailid =
      "Enter a valid alternate email address (maximum 60 characters).";
  }

  if (alternateMobile && !PHONE_PATTERN.test(alternateMobile)) {
    errors.alternate_mob =
      "Alternate Mobile must contain exactly 10 digits.";
  }

  if (Object.keys(errors).length) {
    throw makeValidationError(errors);
  }

  return {
    fname,
    lname,
    email,
    mobile,
    alternateEmail,
    alternateMobile,
  };
}

export function validatePasswordChangePayload(payload = {}) {
  const errors = {};
  const currentPassword = String(payload.currentPassword ?? "").trim();
  const newPassword = String(payload.newPassword ?? "").trim();
  const confirmPassword = String(payload.confirmPassword ?? "").trim();

  if (!currentPassword) {
    errors.currentPassword = "Current Password is required.";
  } else if (currentPassword.length > 20) {
    errors.currentPassword = "Current Password must not exceed 20 characters.";
  }

  try {
    validateNewPassword(newPassword, confirmPassword);
  } catch (error) {
    if (error.message.includes("confirm password")) {
      errors.confirmPassword = error.message;
    } else {
      errors.newPassword = error.message;
    }
  }

  if (Object.keys(errors).length) {
    throw makeValidationError(errors);
  }

  return { currentPassword, newPassword };
}

async function findProfileRecords(adminId, session = null) {
  const adminQuery = Admin.findOne({
    admin_id: adminId,
    admin_status: 1,
  }).select(
    "admin_id admin_username admin_fname admin_lname admin_designation admin_email admin_mobile admin_upm_id admin_image admin_mobile_verification_status admin_email_verification_status is_new_user is_transfer"
  );
  const detailQuery = AdminDetail.findOne({
    fk_admin_id: adminId,
  }).sort({ admin_user_detail_id: -1 });

  if (session) {
    adminQuery.session(session);
    detailQuery.session(session);
  }

  const [admin, detail] = await Promise.all([
    adminQuery.lean(),
    detailQuery.lean(),
  ]);

  if (!admin) {
    throw new Error("Authenticated profile was not found.");
  }

  return { admin, detail };
}

export async function getOwnProfile(adminId, activeRoleName) {
  const id = Number(adminId);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error("Authenticated profile was not found.");
  }

  const { admin, detail } = await findProfileRecords(id);
  const [designation, department] = await Promise.all([
    Designation.findOne({
      designation_id: Number(admin.admin_designation),
    })
      .select("designation_name")
      .lean(),
    detail?.fk_department_id
      ? Department.findOne({
          department_id: Number(detail.fk_department_id),
        })
          .select("department_name")
          .lean()
      : null,
  ]);

  const transferred = Number(admin.is_transfer) === 1;

  return {
    admin_id: admin.admin_id,
    role: String(activeRoleName ?? "").trim(),
    designation: designation?.designation_name ?? "",
    username: admin.admin_username ?? "",
    fname: transferred ? "" : admin.admin_fname ?? "",
    lname: transferred ? "" : admin.admin_lname ?? "",
    email: admin.admin_email ?? "",
    alternate_emailid: transferred ? "" : detail?.alternate_email ?? "",
    mob: admin.admin_mobile ?? "",
    alternate_mob: transferred ? "" : detail?.alternate_mobile_no ?? "",
    department: department?.department_name ?? "",
    mobileVerified: Number(admin.admin_mobile_verification_status) === 1,
    emailVerified: Number(admin.admin_email_verification_status) === 1,
    isNewUser: Number(admin.is_new_user ?? 0),
  };
}

async function initializeProfileHistoryCounter(session) {
  const highestHistory = await UserHistory.findOne(
    {},
    { admin_user_history_id: 1 }
  )
    .sort({ admin_user_history_id: -1 })
    .session(session)
    .lean();

  await Counter.updateOne(
    { _id: "adminUserHistoryId" },
    {
      $max: {
        sequence_value: Math.max(
          2,
          Number(highestHistory?.admin_user_history_id ?? 0)
        ),
      },
    },
    { upsert: true, session }
  );
}

async function initializeAdminDetailCounter(session) {
  const highestDetail = await AdminDetail.findOne(
    {},
    { admin_user_detail_id: 1 }
  )
    .sort({ admin_user_detail_id: -1 })
    .session(session)
    .lean();

  await Counter.updateOne(
    { _id: "adminUserDetailId" },
    {
      $max: {
        sequence_value: Number(highestDetail?.admin_user_detail_id ?? 0),
      },
    },
    { upsert: true, session }
  );
}

async function saveProfileHistory({
  adminId,
  admin,
  detail,
  profile,
  session,
  now,
}) {
  const latestHistory = await UserHistory.findOne({
    fk_admin_id: adminId,
  })
    .sort({ admin_user_history_id: -1 })
    .session(session)
    .lean();

  const historyData = {
    fname: profile.fname.slice(0, 50),
    lname: profile.lname.slice(0, 50),
    fk_admin_id: adminId,
    employee_id: Number(detail?.employee_id) || 0,
    alternate_email: profile.alternateEmail || null,
    alternate_mobile_no: profile.alternateMobile,
    additional_charge: detail?.additional_charge ?? null,
    updated_by_name: `${profile.fname} ${profile.lname}`.trim().slice(0, 50),
    status: 1,
  };

  await UserHistory.updateMany(
    { fk_admin_id: adminId, status: 1 },
    { $set: { status: 0 } },
    { session }
  );

  if (Number(admin.is_new_user) === 0 || !latestHistory) {
    await initializeProfileHistoryCounter(session);
    const historyId = await getNextSequence("adminUserHistoryId", session);
    await UserHistory.create(
      [
        {
          admin_user_history_id: historyId,
          ...historyData,
          created_by: adminId,
          updated_by: adminId,
          created_date: now,
          update_date: null,
        },
      ],
      { session }
    );
    return;
  }

  await UserHistory.updateOne(
    {
      admin_user_history_id: latestHistory.admin_user_history_id,
      fk_admin_id: adminId,
    },
    {
      $set: {
        ...historyData,
        updated_by: adminId,
        update_date: now,
      },
    },
    { session }
  );
}

export async function updateOwnProfile({ adminId, payload }) {
  const id = Number(adminId);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error("Authenticated profile was not found.");
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const { admin, detail } = await findProfileRecords(id, session);
      const profile = validateProfilePayload(payload, admin, detail);

      if (!String(admin.admin_email ?? "").trim()) {
        const duplicateEmail = await Admin.exists({
          admin_id: { $ne: id },
          admin_email: profile.email,
        }).session(session);
        if (duplicateEmail) {
          throw makeValidationError({
            email: "This email address is already registered.",
          });
        }
      }

      if (!String(admin.admin_mobile ?? "").trim()) {
        const duplicateMobile = await Admin.exists({
          admin_id: { $ne: id },
          admin_mobile: profile.mobile,
        }).session(session);
        if (duplicateMobile) {
          throw makeValidationError({
            mob: "This mobile number is already registered.",
          });
        }
      }

      const now = new Date();
      const nextIsNewUser =
        Number(admin.is_new_user) === 0 || Number(admin.is_new_user) === 1
          ? 2
          : Number(admin.is_new_user) === 2
            ? 3
            : Number(admin.is_new_user) === 3
              ? 4
              : Number(admin.is_new_user ?? 0);

      const adminUpdate = {
        admin_fname: profile.fname
          .toLowerCase()
          .replace(/\b[a-z]/g, (character) => character.toUpperCase()),
        admin_lname: profile.lname
          .toLowerCase()
          .replace(/\b[a-z]/g, (character) => character.toUpperCase()),
        is_new_user: nextIsNewUser,
        is_transfer: 0,
        admin_edit_by: id,
        admin_edit_date: now,
      };

      if (!String(admin.admin_email ?? "").trim()) {
        adminUpdate.admin_email = profile.email;
        adminUpdate.admin_email_verification_status = 0;
        adminUpdate.admin_email_verification_code = "";
      }

      if (!String(admin.admin_mobile ?? "").trim()) {
        adminUpdate.admin_mobile = profile.mobile;
        adminUpdate.admin_mobile_verification_status = 0;
        adminUpdate.admin_mobile_verification_code = "";
      }

      await Admin.updateOne(
        { admin_id: id, admin_status: 1 },
        { $set: adminUpdate },
        { session }
      );

      const detailUpdate = {
        alternate_email: profile.alternateEmail,
        alternate_mobile_no: profile.alternateMobile,
        status: 1,
        updated_by: id,
        update_date: now,
      };

      if (detail) {
        await AdminDetail.updateOne(
          {
            admin_user_detail_id: detail.admin_user_detail_id,
            fk_admin_id: id,
          },
          { $set: detailUpdate },
          { session }
        );
      } else {
        await initializeAdminDetailCounter(session);
        const detailId = await getNextSequence("adminUserDetailId", session);
        await AdminDetail.create(
          [
            {
              admin_user_detail_id: detailId,
              fk_admin_id: id,
              fk_district_id: 0,
              ...detailUpdate,
              created_by: id,
              created_date: now,
            },
          ],
          { session }
        );
      }

      await saveProfileHistory({
        adminId: id,
        admin,
        detail,
        profile,
        session,
        now,
      });
    });
  } finally {
    await session.endSession();
  }
}

export async function changeOwnPassword({ adminId, payload }) {
  const id = Number(adminId);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error("Authenticated profile was not found.");
  }

  const { currentPassword, newPassword } =
    validatePasswordChangePayload(payload);
  const admin = await Admin.findOne({
    admin_id: id,
    admin_status: 1,
  }).select("+password_hash");

  if (!admin || !admin.password_hash) {
    throw new Error("Current password could not be verified.");
  }

  if (!(await bcrypt.compare(currentPassword, admin.password_hash))) {
    const error = new Error("Current password is incorrect.");
    error.code = "CURRENT_PASSWORD_INVALID";
    throw error;
  }

  const now = new Date();
  const nextTokenVersion = Number(admin.auth_token_version ?? 0) + 1;
  const passwordHash = await bcrypt.hash(newPassword, 12);
  const result = await Admin.updateOne(
    {
      admin_id: id,
      admin_status: 1,
      auth_token_version: {
        $in:
          admin.auth_token_version == null
            ? [0, null]
            : [Number(admin.auth_token_version)],
      },
    },
    {
      $set: {
        password_hash: passwordHash,
        must_change_password: false,
        password_updated_at: now,
        last_update_password_date: now,
        admin_password: null,
        admin_password_new: null,
        admin_edit_by: id,
        admin_edit_date: now,
        password_reset_token_hash: null,
        password_reset_expires: null,
        failed_login_attempts: 0,
        last_failed_login: null,
        locked_until: null,
      },
      $inc: {
        auth_token_version: 1,
      },
    }
  );

  if (!result.matchedCount) {
    const error = new Error("Password changed in another session. Please try again.");
    error.code = "PASSWORD_CHANGE_CONFLICT";
    throw error;
  }

  return nextTokenVersion;
}
