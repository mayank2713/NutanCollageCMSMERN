import dotenv from "dotenv";
dotenv.config();

import connectDB from "./src/config/db.js";
import Admin from "./src/modules/admin/admin.model.js";
import PrivilegeAssignment from "./src/modules/privilegeAssignment/privilegeAssignment.model.js";
import Role from "./src/modules/role/role.model.js";

const run = async () => {
  try {
    await connectDB();

    const admin = await Admin.findOne({
      admin_username: "superadmin",
    }).lean();

    if (!admin) {
      console.log("SuperAdmin not found.");
      process.exit(0);
    }

    console.log("\n========== ADMIN ==========");
    console.log({
      admin_id: admin.admin_id,
      username: admin.admin_username,
      status: admin.admin_status,
    });

    const assignments = await PrivilegeAssignment.find({
      fk_admin_id: admin.admin_id,
    }).lean();

    console.log("\n========== ASSIGNMENTS ==========");
    console.log(JSON.stringify(assignments, null, 2));

    const roles = await Role.find({}).lean();

    console.log("\n========== ROLES ==========");
    console.log(
      JSON.stringify(
        roles.map((role) => ({
          id: role.id,
          name: role.upm_name,
          isdelete: role.isdelete,
          upm_range: role.upm_range,
        })),
        null,
        2
      )
    );

    process.exit(0);
  } catch (error) {
    console.error("Diagnostic failed:", error);
    process.exit(1);
  }
};

run();