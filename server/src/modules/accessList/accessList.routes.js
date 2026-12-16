
import express from "express";

import {
  listAccessLists,
  listAccessListMenus,
  getAccessList,
  addAccessList,
  editAccessList,
  removeAccessList,
} from "./accessList.controller.js";

import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import superAdminOnlyMiddleware from "../../middlewares/superAdminOnly.middleware.js";

const router = express.Router();

// Require an authenticated admin.
router.use(authMiddleware);

// Resolve the currently active role.
router.use(activePrivilegeMiddleware);

// Only Super Admin can access Access List operations.
router.use(superAdminOnlyMiddleware);

// List records
router.get("/", listAccessLists);

// Module dropdown
router.get("/menus", listAccessListMenus);

// Single record
router.get("/:id", getAccessList);

// Create
router.post("/", addAccessList);

// Update
router.put("/:id", editAccessList);

// Delete
router.delete("/:id", removeAccessList);

export default router;
