
import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";

import {
  getFrontMenus,
  getFrontMenuOptionsController,
  getFrontMenuController,
  createFrontMenuController,
  updateFrontMenuController,
  saveFrontMenuHierarchyController,
  deleteFrontMenuController,
} from "./frontMenu.controller.js";

const router = express.Router();

router.use(authMiddleware);
router.use(activePrivilegeMiddleware);

router.get("/options", getFrontMenuOptionsController);
router.get("/", getFrontMenus);
router.get("/:id", getFrontMenuController);
router.post("/", createFrontMenuController);
router.put("/hierarchy", saveFrontMenuHierarchyController);
router.put("/:id", updateFrontMenuController);
router.delete("/:id", deleteFrontMenuController);

export default router;
