import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function importAdminDetails() {
    try {
        const mongoUri = process.env.MONGODB_URI;

        if (!mongoUri) {
            throw new Error("MONGODB_URI is missing from .env");
        }

        const jsonPath = path.join(
            __dirname,
            "..",
            "..",
            "tbl_admin_user_detail_migration.json"
        );

        if (!fs.existsSync(jsonPath)) {
            throw new Error(`Migration JSON not found: ${jsonPath}`);
        }

        const records = JSON.parse(
            fs.readFileSync(jsonPath, "utf8")
        );

        if (!Array.isArray(records) || records.length !== 72) {
            throw new Error(`Expected 72 records. Found: ${records.length}`);
        }

        await mongoose.connect(mongoUri);

        const collection = mongoose.connection.db.collection(
            "tbl_admin_user_detail"
        );

        const existingCount = await collection.countDocuments();

        if (existingCount !== 0) {
            throw new Error(
                `Import aborted. Collection already contains ${existingCount} records.`
            );
        }

        console.log("MongoDB connected.");
        console.log("Records prepared:", records.length);
        console.log("Starting import...");

        const result = await collection.insertMany(records, {
            ordered: true
        });

        const finalCount = await collection.countDocuments();

        const ids = await collection
            .find(
                {},
                { projection: { admin_user_detail_id: 1, _id: 0 } }
            )
            .sort({ admin_user_detail_id: 1 })
            .toArray();

        console.log("\nImport completed.");
        console.log("Inserted:", result.insertedCount);
        console.log("Collection count:", finalCount);
        console.log("First ID:", ids[0]?.admin_user_detail_id);
        console.log("Last ID:", ids[ids.length - 1]?.admin_user_detail_id);

        if (result.insertedCount !== 72 || finalCount !== 72) {
            throw new Error("Import verification failed.");
        }

        console.log("VERIFICATION PASSED.");

    } catch (error) {
        console.error("\nIMPORT ERROR:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

importAdminDetails();