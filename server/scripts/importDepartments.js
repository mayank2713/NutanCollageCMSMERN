
import "dotenv/config";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import Department from "../src/modules/adminMapping/department.model.js";

const DATA_FILE = path.resolve("data", "m_department.json");
const APPLY_CHANGES = process.argv.includes("--apply");

const validateDepartments = (departments) => {
  if (!Array.isArray(departments)) {
    throw new Error("Department JSON must contain an array.");
  }

  if (departments.length !== 66) {
    throw new Error(
      `Expected 66 department records, found ${departments.length}.`
    );
  }

  const ids = new Set();

  for (const department of departments) {
    const id = Number(department.department_id);

    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("Invalid department_id found in JSON.");
    }

    if (ids.has(id)) {
      throw new Error(`Duplicate department_id found: ${id}`);
    }

    if (
      typeof department.department_name !== "string" ||
      !department.department_name.trim()
    ) {
      throw new Error(`Invalid department name for ID ${id}.`);
    }

    ids.add(id);
  }
};

const importDepartments = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from server/.env.");
    }

    if (!fs.existsSync(DATA_FILE)) {
      throw new Error(`Department JSON file not found: ${DATA_FILE}`);
    }

    const departments = JSON.parse(
      fs.readFileSync(DATA_FILE, "utf8")
    );

    validateDepartments(departments);

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected successfully.");

    const existingCount = await Department.countDocuments();

    console.log(`Records currently in m_department: ${existingCount}`);
    console.log(`Records in source JSON: ${departments.length}`);

    if (!APPLY_CHANGES) {
      console.log("\nDRY RUN: No database changes were made.");
      console.log(
        "Review the source data, then run with --apply to import."
      );
      return;
    }

    const operations = departments.map((department) => ({
      updateOne: {
        filter: {
          department_id: Number(department.department_id),
        },
        update: {
          $set: {
            ...department,
            department_id: Number(department.department_id),
          },
        },
        upsert: true,
      },
    }));

    const result = await Department.bulkWrite(operations, {
      ordered: true,
    });

    const finalCount = await Department.countDocuments();

    console.log("\nDepartment import completed.");
    console.log(`Inserted: ${result.upsertedCount}`);
    console.log(`Updated: ${result.modifiedCount}`);
    console.log(`Matched: ${result.matchedCount}`);
    console.log(`Final collection count: ${finalCount}`);
  } catch (error) {
    console.error("\nDepartment import failed:");
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

importDepartments();
