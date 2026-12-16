import dotenv from "dotenv";
dotenv.config();

import connectDB from "./src/config/db.js";
import Admin from "./src/modules/admin/admin.model.js";
import Role from "./src/modules/role/role.model.js";
import PrivilegeAssignment from "./src/modules/privilegeAssignment/privilegeAssignment.model.js";

const run = async () => {
  try {
    await connectDB();

    const admin = await Admin.findOne({
      admin_username: "superadmin",
      admin_status: 1,
    }).lean();

    if (!admin) {
      throw new Error("Active SuperAdmin not found.");
    }

    const role = await Role.findOne({
      id: 1,
      isdelete: 0,
    }).lean();

    if (!role) {
      throw new Error("Active SuperAdmin role not found.");
    }

    const existing = await PrivilegeAssignment.findOne({
      fk_admin_id: admin.admin_id,
      fk_upm_id: role.id,
      is_delete: 0,
    }).lean();

    if (existing) {
      console.log("Assignment already exists:");
      console.log(existing);
      process.exit(0);
    }

    const lastAssignment = await PrivilegeAssignment.findOne({})
      .sort({ id: -1 })
      .lean();

    const nextId = (Number(lastAssignment?.id) || 0) + 1;

    const assignment = await PrivilegeAssignment.create({
      id: nextId,
      actual_admin_user: 0,
      fk_admin_id: admin.admin_id,
      fk_department_id: 0,
      fk_designation_id: Number(admin.admin_designation) || 0,
      fk_upm_id: role.id,
      fk_gram_panchayat_code: 0,
      fk_block_code: 0,
      fk_district_code: 0,
      fk_gp_id: 0,
      from_date: null,
      to_date: null,
      additional_charge_reason: 0,
      verification_doc: null,
      remark: "Local development bootstrap assignment",
      status: 1,
      added_by: admin.admin_id,
      added_date: new Date(),
      edit_by: 0,
      edit_date: null,
      is_default: 1,
      is_delete: 0,
    });

    console.log("\nDevelopment assignment created:");
    console.log(assignment);

    process.exit(0);
  } catch (error) {
    console.error("\nBootstrap failed:", error);
    process.exit(1);
  }
};

run();