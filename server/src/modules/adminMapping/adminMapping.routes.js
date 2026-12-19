
import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";

import {
  listAdministrators,
  listDesignationsByRole,
  listDepartmentsForUserCreation,
  listMasterDesignationsController,
  createMasterDesignationController,
  updateMasterDesignationController,
  getMasterDesignationController,
} from "./adminMapping.controller.js";

const router = express.Router();

// Authentication and active privilege protection
router.use(authMiddleware);
router.use(activePrivilegeMiddleware);

// Administrator listing
router.get("/", listAdministrators);

// Designation dropdown based on selected role
router.get("/designations", listDesignationsByRole);

router.get("/master-designations", listMasterDesignationsController);
router.get("/master-designations/:id", getMasterDesignationController);
router.post("/master-designations", createMasterDesignationController);
router.put("/master-designations/:id", updateMasterDesignationController);

// Department dropdown for Department-level user creation
router.get("/departments", listDepartmentsForUserCreation);

export default router;
