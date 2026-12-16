
import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";

import {
  listAdministrators,
  listDesignationsByRole,
  listDepartmentsForUserCreation,
} from "./adminMapping.controller.js";

const router = express.Router();

// Authentication and active privilege protection
router.use(authMiddleware);
router.use(activePrivilegeMiddleware);

// Administrator listing
router.get("/", listAdministrators);

// Designation dropdown based on selected role
router.get("/designations", listDesignationsByRole);

// Department dropdown for Department-level user creation
router.get("/departments", listDepartmentsForUserCreation);

export default router;
