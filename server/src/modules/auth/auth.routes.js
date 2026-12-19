
import express from "express";
import {
  login,
  getCurrentUser,
  logout,
  forgotPassword,
  forgotPasswordByUsername,
  deliverUsernamePasswordReset,
  validatePasswordResetToken,
  resetPassword,
} from "./auth.controller.js";

import {
  generateCaptcha,
} from "./captcha.controller.js";

const router = express.Router();

// CAPTCHA
router.get("/captcha", generateCaptcha);

// Authentication
router.post("/login", login);
router.get("/me", getCurrentUser);
router.post("/logout", logout);
// Forgot Password
router.post("/forgot-password", forgotPassword);
router.post("/forgot-password/username", forgotPasswordByUsername);
router.post("/forgot-password/username/deliver", deliverUsernamePasswordReset);

// Validate reset link
router.get("/reset-password/:token", validatePasswordResetToken);

// Save new password
router.post("/reset-password", resetPassword);

export default router;
