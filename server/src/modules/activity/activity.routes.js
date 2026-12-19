import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import {
  createActivityBudgetController,
  createActivityController,
  deleteActivityController,
  exportActivityOverviewController,
  exportActivityRecordsController,
  getActivityBudgetController,
  getActivityOptionsController,
  getActivityRecordController,
  listActivityOverviewController,
  listActivityRecordsController,
  requireActivityAccess,
  updateActivityController,
} from "./activity.controller.js";

const router = express.Router();

router.use(authMiddleware, activePrivilegeMiddleware, requireActivityAccess);

router.get("/overview", listActivityOverviewController);
router.post("/overview/export", exportActivityOverviewController);
router.get("/options", getActivityOptionsController);
router.get("/records", listActivityRecordsController);
router.post("/records/export", exportActivityRecordsController);
router.post("/records", createActivityController);
router.get("/records/:id", getActivityRecordController);
router.put("/records/:id", updateActivityController);
router.delete("/records/:id", deleteActivityController);
router.get(
  "/budgets/:outputId/:departmentId",
  getActivityBudgetController
);
router.post("/budgets", createActivityBudgetController);

export default router;
