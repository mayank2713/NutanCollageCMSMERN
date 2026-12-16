import "dotenv/config";
import bcrypt from "bcryptjs";
import connectDB from "./src/config/db.js";
import Admin from "./src/modules/admin/admin.model.js";

await connectDB();

const hash = await bcrypt.hash("Admin@12345", 12);

const result = await Admin.updateOne(
  { admin_username: "superadmin" },
  {
    $set: {
      password_hash: hash,
      password_updated_at: new Date(),
      failed_login_attempts: 0,
      last_failed_login: null,
      locked_until: null,
    },
  }
);

console.log("Updated:", result.modifiedCount);
process.exit(0);