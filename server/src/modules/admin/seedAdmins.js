import mongoose from "mongoose";
import Admin from "./admin.model.js";
import dotenv from "dotenv";

dotenv.config();

const admins = [
  {
    admin_id: 1,
    admin_username: "superadmin",
    admin_fname: "Keshav",
    admin_lname: "Raghuvanshi",
    admin_designation: 1,
    admin_status: 1,
  },
  {
    admin_id: 2,
    admin_username: "admin",
    admin_fname: "Mp State Women",
    admin_lname: "Commission",
    admin_designation: 2,
    admin_status: 1,
  },
];

async function seedAdmins() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from .env");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    for (const admin of admins) {
      await Admin.updateOne(
        { admin_id: admin.admin_id },
        { $set: admin },
        { upsert: true }
      );
    }

    console.log("Original admin identities imported successfully.");
    console.log("Admin IDs 1 and 2 preserved.");
  } catch (error) {
    console.error("Admin identity import failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedAdmins();