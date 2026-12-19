import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import {
  getFrontUserController,
  listFrontUsersController,
  requireFrontUserDetailsAccess,
  requireFrontUserMenuAccess,
  updateFrontUserController,
} from "./frontUser.controller.js";

const router = express.Router();

router.use(authMiddleware, activePrivilegeMiddleware, requireFrontUserMenuAccess);

router.get("/", listFrontUsersController);
router.get("/:userId", requireFrontUserDetailsAccess, getFrontUserController);
router.patch("/:userId", requireFrontUserDetailsAccess, updateFrontUserController);

export default router;
