import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";

import {
  getMyAssignments,
  switchAssignment,
  setDefaultAssignment,
} from "./privilegeAssignment.controller.js";

const router = express.Router();

router.get(
  "/my",
  authMiddleware,
  getMyAssignments
);

router.post(
  "/switch/:id",
  authMiddleware,
  switchAssignment
);

router.post(
  "/default/:id",
  authMiddleware,
  setDefaultAssignment
);

export default router;