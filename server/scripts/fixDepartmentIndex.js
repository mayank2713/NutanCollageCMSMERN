
import "dotenv/config";
import mongoose from "mongoose";
import Department from "../src/modules/adminMapping/department.model.js";

const fixDepartmentIndex = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const duplicates = await Department.aggregate([
      {
        $group: {
          _id: "$department_id",
          count: { $sum: 1 },
        },
      },
      {
        $match: {
          count: { $gt: 1 },
        },
      },
    ]);

    if (duplicates.length > 0) {
      console.error("Duplicate department IDs found:", duplicates);
      return;
    }

    const indexes = await Department.collection.indexes();

    const existingIndex = indexes.find(
      (index) => index.name === "department_id_1"
    );

    if (existingIndex && !existingIndex.unique) {
      await Department.collection.dropIndex("department_id_1");
    }

    await Department.collection.createIndex(
      { department_id: 1 },
      { unique: true }
    );

    console.log("Unique department index verified successfully.");
    console.log(await Department.collection.indexes());
  } catch (error) {
    console.error("Index correction failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

fixDepartmentIndex();
