
import "dotenv/config";
import mongoose from "mongoose";

import Menu from "./src/modules/menu/menu.model.js";
import MenuLog from "./src/modules/menu/menuLog.model.js";
import { getNextSequence } from "./src/utils/counter.util.js";

const TEST_MENU_ID = 370;

const runRollbackTest = async () => {
  let session;

  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB Connected.");

    const menu = await Menu.findOne({ id: TEST_MENU_ID }).lean();

    if (!menu) {
      throw new Error("TEST_MENU_NOT_FOUND");
    }

    session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        console.log("Transaction started.");

        const logId = await getNextSequence("menuLogId", session);

        await MenuLog.create(
          [
            {
              log_id: logId,
              ...menu,
              log_created_by: 0,
              log_created_date: new Date(),
              operation_type: 2,
            },
          ],
          { session }
        );

        console.log("Temporary log inserted inside transaction.");

        await Menu.deleteOne(
          { id: TEST_MENU_ID },
          { session }
        );

        console.log("Menu deleted inside transaction.");

        // Deliberately force an error to test rollback.
        throw new Error("FORCED_ROLLBACK_TEST");
      });
    } catch (error) {
      if (error.message === "FORCED_ROLLBACK_TEST") {
        console.log("Forced error detected. Transaction should rollback.");
      } else {
        throw error;
      }
    }

    const restoredMenu = await Menu.findOne({
      id: TEST_MENU_ID,
    }).lean();

    const testLog = await MenuLog.findOne({
      id: TEST_MENU_ID,
    }).lean();

    console.log("\n--- ROLLBACK VERIFICATION ---");

    console.log(
      "Menu restored:",
      restoredMenu ? "YES" : "NO"
    );

    console.log(
      "Test log persisted:",
      testLog ? "YES" : "NO"
    );

    if (restoredMenu && !testLog) {
      console.log("\nROLLBACK TEST PASSED!");
    } else {
      console.log("\nROLLBACK TEST FAILED!");
    }
  } catch (error) {
    console.error("Rollback test error:", error);
  } finally {
    if (session) {
      await session.endSession();
    }

    await mongoose.disconnect();
  }
};

runRollbackTest();
