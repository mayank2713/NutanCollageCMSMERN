import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";
import {
  getProfile,
  changePassword,
  requestMobileOtp,
  updateProfile,
  verifyMobileOtp,
} from "./profile.controller.js";

const router = express.Router();

router.use(authMiddleware, activePrivilegeMiddleware);

router.get("/", getProfile);
router.put("/", updateProfile);
router.put("/password", changePassword);
router.post("/mobile-otp", requestMobileOtp);
router.post("/mobile-otp/verify", verifyMobileOtp);

export default router;
