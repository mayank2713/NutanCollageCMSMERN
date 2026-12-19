import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import {
  createMasterRecordController,
  createPortalMaintenanceController,
  deleteMasterRecordController,
  getPortalMaintenanceController,
  listMasterRecordsController,
  permanentlyDeleteMasterRecordController,
  restoreMasterRecordController,
  updateMasterRecordController,
} from "./masterManagement.controller.js";

const router = express.Router();

router.use(authMiddleware, activePrivilegeMiddleware);

router.get("/portal-maintenance", getPortalMaintenanceController);
router.post("/portal-maintenance", createPortalMaintenanceController);

router.get("/:type", listMasterRecordsController);
router.post("/:type", createMasterRecordController);
router.put("/:type/:id", updateMasterRecordController);
router.delete("/:type/:id/permanent", permanentlyDeleteMasterRecordController);
router.post("/:type/:id/restore", restoreMasterRecordController);
router.delete("/:type/:id", deleteMasterRecordController);

export default router;
