
import express from "express";

import {
  listACLs,
  listACLRoles,
  listACLModules,
  getACL,
  addACL,
  editACL,
  removeACL,
} from "./acl.controller.js";

import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import superAdminOnlyMiddleware from "../../middlewares/superAdminOnly.middleware.js";

const router = express.Router();

// All ACL routes require authentication.
router.use(authMiddleware);

// Resolve the currently active role.
router.use(activePrivilegeMiddleware);

// Only Super Admin can access Assign User Access (ACL) operations.
router.use(superAdminOnlyMiddleware);

// List ACL records
router.get("/", listACLs);

// Dropdown data
router.get("/roles", listACLRoles);
router.get("/modules", listACLModules);

// Single ACL record
router.get("/:id", getACL);

// Create ACL
router.post("/", addACL);

// Update ACL
router.put("/:id", editACL);

// Delete ACL
router.delete("/:id", removeACL);

export default router;
