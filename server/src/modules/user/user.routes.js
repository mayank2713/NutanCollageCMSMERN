
import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";

import {
  getUserListController,
  createUserController,
  getUserController,
  getUserHistoryController,
  updateUserController,
  exportUsersToExcel,
} from "./user.controller.js";

const router = express.Router();

router.use(authMiddleware);
router.use(activePrivilegeMiddleware);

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

export default router;
