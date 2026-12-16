
import "dotenv/config";
import mongoose from "mongoose";
import UserHistory from "./src/modules/user/userHistory.model.js";

try {
  await mongoose.connect(process.env.MONGODB_URI);

  const rows = await UserHistory.find({
    admin_user_history_id: { $in: [1, 2] },
  })
    .sort({ admin_user_history_id: 1 })
    .lean();

  console.log("Verified records:", rows.length);
  console.log(JSON.stringify(rows, null, 2));
} catch (error) {
  console.error("Verification failed:", error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
