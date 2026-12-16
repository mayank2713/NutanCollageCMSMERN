
import express from "express";

import {
  createMenuController,
  getMenusController,
  getMenuTreeController,
  updateMenuController,
  deleteMenuController,
  saveMenuHierarchyController,
} from "./menu.controller.js";

import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import superAdminOnlyMiddleware from "../../middlewares/superAdminOnly.middleware.js";

const router = express.Router();

// Require an authenticated admin.
router.use(authMiddleware);

// Resolve the currently active role.
router.use(activePrivilegeMiddleware);

// Only Super Admin can access Admin Menu operations.
router.use(superAdminOnlyMiddleware);

// Fetch menu hierarchy
router.get("/tree", getMenuTreeController);

// Save menu hierarchy and ordering
router.put("/reorder", saveMenuHierarchyController);

// Fetch all menus
router.get("/", getMenusController);

// Create menu
router.post("/", createMenuController);

// Update menu
router.put("/:id", updateMenuController);

// Delete menu hierarchy
router.delete("/:id", deleteMenuController);

export default router;
