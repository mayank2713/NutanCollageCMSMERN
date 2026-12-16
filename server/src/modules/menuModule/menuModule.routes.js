
import express from "express";

import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import superAdminOnlyMiddleware from "../../middlewares/superAdminOnly.middleware.js";

import {
  listMenuModules,
  getMenuModule,
  addMenuModule,
  editMenuModule,
  removeMenuModule,
} from "./menuModule.controller.js";

const router = express.Router();

router.use(authMiddleware);
router.use(activePrivilegeMiddleware);
router.use(superAdminOnlyMiddleware);

router.get("/", listMenuModules);
router.get("/:id", getMenuModule);
router.post("/", addMenuModule);
router.put("/:id", editMenuModule);
router.delete("/:id", removeMenuModule);

export default router;
