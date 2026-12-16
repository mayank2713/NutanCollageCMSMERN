
import "dotenv/config";
import mongoose from "mongoose";
import UserHistory from "../src/modules/user/userHistory.model.js";

const records = [
  {
    admin_user_history_id: 1,
    fname: "rohit",
    lname: "thakur",
    fk_admin_id: 3,
    alternate_mobile_no: "",
    alternate_email: "",
    joining_date: null,
    retirement_date: null,
    present_posting: null,
    reporting_officer_designation: null,
    reporting_officer_name: null,
    additional_charge: "",
    employee_id: 0,
    created_by: 3,
    updated_by: 0,
    updated_by_name: "rohit thakur",
    created_date: new Date("2023-12-18T12:17:12"),
    transfer_date: null,
    update_date: null,
    status: 0,
    remark: null,
  },
  {
    admin_user_history_id: 2,
    fname: "rohit",
    lname: "thakur",
    fk_admin_id: 13,
    alternate_mobile_no: "",
    alternate_email: "",
    joining_date: null,
    retirement_date: null,
    present_posting: null,
    reporting_officer_designation: null,
    reporting_officer_name: null,
    additional_charge: "",
    employee_id: 0,
    created_by: 13,
    updated_by: 0,
    updated_by_name: "rohit thakur",
    created_date: new Date("2023-12-18T23:57:06"),
    transfer_date: null,
    update_date: null,
    status: 0,
    remark: null,
  },
];

const applyChanges = process.argv.includes("--apply");

async function run() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from server/.env");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Connected database:", mongoose.connection.name);
    console.log("Original SQL records:", records.length);

    const ids = records.map((record) => record.admin_user_history_id);

    if (new Set(ids).size !== ids.length) {
      throw new Error("Duplicate history IDs found in import data.");
    }

    const existing = await UserHistory.find({
      admin_user_history_id: { $in: ids },
    })
      .select("admin_user_history_id")
      .lean();

    const existingIds = new Set(
      existing.map((record) => record.admin_user_history_id)
    );

    const missingRecords = records.filter(
      (record) => !existingIds.has(record.admin_user_history_id)
    );

    console.log("Existing matching records:", existing.length);
    console.log("Records to insert:", missingRecords.length);
    console.log("Existing history collection count:", await UserHistory.countDocuments());

    if (missingRecords.length === 0) {
      console.log("Nothing to import. All original IDs already exist.");
      return;
    }

    console.log(
      "Pending IDs:",
      missingRecords.map((record) => record.admin_user_history_id)
    );

    if (!applyChanges) {
      console.log("\nDRY RUN ONLY — no database changes made.");
      console.log("Run with --apply to insert the missing records.");
      return;
    }

    await UserHistory.insertMany(missingRecords, { ordered: true });

    const imported = await UserHistory.find({
      admin_user_history_id: { $in: ids },
    })
      .sort({ admin_user_history_id: 1 })
      .lean();

    console.log("\nImport completed.");
    console.log("Verified original records:", imported.length);
    console.log(
      "Imported IDs:",
      imported.map((record) => record.admin_user_history_id)
    );
  } catch (error) {
    console.error("User History import failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();
