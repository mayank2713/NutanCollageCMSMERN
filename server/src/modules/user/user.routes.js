
import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import superAdminOnlyMiddleware from "../../middlewares/superAdminOnly.middleware.js";
import { ROLE_IDS } from "../role/rolePolicy.js";

import {
  getUserListController,
  createUserController,
  getUserController,
  getUserHistoryController,
  updateUserController,
  deleteUserController,
  exportUsersToExcel,
} from "./user.controller.js";

const router = express.Router();

export function requireUserManagementAccess(req, res, next) {
  const primaryRoleId = Number(
    req.activePrivilege?.primary_role_id || 0
  );
  const roleId = Number(req.activePrivilege?.role_id || 0);
  const menuIds = req.activePrivilege?.menu_ids || [];

  if (
    primaryRoleId !== ROLE_IDS.SUPER_ADMIN &&
    !(roleId === 2 && menuIds.some((id) => Number(id) === 4))
  ) {
    return res.status(403).json({
      success: false,
      message: "You do not have permission to create users.",
    });
  }

  return next();
}

export const requireUserCreationAccess =
  requireUserManagementAccess;

router.use(authMiddleware);
router.use(activePrivilegeMiddleware);
router.use(requireUserManagementAccess);

// User listing
router.get("/", getUserListController);

// Excel export — keep before the generic :id route.
router.get("/export/excel", exportUsersToExcel);

// Create user
router.post("/", createUserController);

// User history
router.get("/:id/history", getUserHistoryController);

// User details
router.get("/:id", getUserController);

// Update user
router.put("/:id", updateUserController);

// Permanent delete user (SuperAdmin primary role only)
router.delete("/:id", superAdminOnlyMiddleware, deleteUserController);

export default router;
