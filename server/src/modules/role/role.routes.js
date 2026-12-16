
import express from "express";

import {
  listRoles,
  roleDetail,
  privilegeTree,
  addRole,
  editRole,
} from "./role.controller.js";

import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import superAdminOnlyMiddleware from "../../middlewares/superAdminOnly.middleware.js";

const router = express.Router();

// Require an authenticated admin.
router.use(authMiddleware);

// Resolve the currently active role.
router.use(activePrivilegeMiddleware);

// Only Super Admin can access Role Management operations.
router.use(superAdminOnlyMiddleware);

router.get("/", listRoles);
router.get("/menus/tree", privilegeTree);
router.get("/:id", roleDetail);
router.post("/", addRole);
router.put("/:id", editRole);

export default router;
