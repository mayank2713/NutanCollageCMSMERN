
import Admin from "../admin/admin.model.js";
import { authenticateAdmin } from "./auth.service.js";
import { consumeCaptcha } from "./captcha.controller.js";

import {
  findAdminForPasswordReset,
  createAdminPasswordResetToken,
  isAdminPasswordResetTokenValid,
  completeAdminPasswordReset,
} from "./passwordReset.service.js";

import {
  isMpsevaConfigured,
  sendPasswordResetSms,
} from "./passwordResetSms.service.js";
import {
  findAdminByUsername,
  maskEmail,
  maskMobile,
  createRecoveryContext,
  consumeRecoveryContext,
} from "./usernameRecovery.service.js";
import {
  isSmtpConfigured,
  sendPasswordResetEmail,
} from "../email/email.service.js";

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

// Admin login
export async function login(req, res) {
  try {
    const { username, password, captcha } = req.body;

    // Verify CAPTCHA before checking credentials.
    const captchaValid = await consumeCaptcha(req, captcha);

    if (!captchaValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired security code. Please try again.",
        code: "INVALID_CAPTCHA",
      });
    }

    // Existing username/password authentication.
    const admin = await authenticateAdmin(username, password);

    // Fetch the current token version.
    const adminRecord = await Admin.findOne({
      admin_id: admin.admin_id,
    }).select("auth_token_version");

    // Regenerate session to prevent session fixation.
    await regenerateSession(req);

    req.session.authenticated = true;
    req.session.admin_id = admin.admin_id;
    req.session.auth_token_version =
      adminRecord?.auth_token_version ?? 0;
    req.session.login_time = new Date();

    await saveSession(req);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        admin,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(401).json({
      success: false,
      message: error.message || "Login failed.",
    });
  }
}

// Get current authenticated admin
export async function getCurrentUser(req, res) {
  try {
    if (!req.session?.authenticated || !req.session.admin_id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const admin = await Admin.findOne({
      admin_id: req.session.admin_id,
      admin_status: 1,
    });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Session is no longer valid.",
      });
    }

    if (
      (admin.auth_token_version ?? 0) !==
      (req.session.auth_token_version ?? 0)
    ) {
      return res.status(401).json({
        success: false,
        message: "Session has been revoked.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        admin: {
          admin_id: admin.admin_id,
          admin_username: admin.admin_username,
          admin_fname: admin.admin_fname,
          admin_lname: admin.admin_lname,
          admin_designation: admin.admin_designation,
          must_change_password: admin.must_change_password === true,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to verify session.",
    });
  }
}

// Admin logout
export async function logout(req, res) {
  if (!req.session) {
    return res.status(200).json({
      success: true,
      message: "Logged out.",
    });
  }

  req.session.destroy((error) => {
    res.clearCookie("nutan_cms_sid", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    });

    if (error) {
      return res.status(500).json({
        success: false,
        message: "Unable to complete logout.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Logout successful.",
    });
  });
}


const PASSWORD_RESET_MESSAGE =
  "If an account matches the provided information, a password reset link will be sent.";

// Request a password reset.
export async function forgotPassword(req, res) {
  try {
    const { identifier, captcha, deliveryMethod } = req.body;

    // Use the same session-based CAPTCHA as the login page.
    const captchaValid = await consumeCaptcha(req, captcha);

    if (!captchaValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired security code. Please try again.",
        code: "INVALID_CAPTCHA",
      });
    }

    if (
      typeof identifier !== "string" ||
      !identifier.trim() ||
      identifier.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email, mobile number or username.",
      });
    }

    const admin = await findAdminForPasswordReset(identifier);

    // Do not reveal whether an account exists.
    if (!admin) {
      return res.status(200).json({
        success: true,
        message: PASSWORD_RESET_MESSAGE,
      });
    }

    const { token } = await createAdminPasswordResetToken(admin);

    const clientUrl = (
      process.env.CLIENT_URL || "http://localhost:5175"
    ).replace(/\/+$/, "");

    const resetUrl =
      `${clientUrl}/reset-password/${encodeURIComponent(token)}`;

    const recipientName = `${admin.admin_fname || ""} ${admin.admin_lname || ""}`.trim();
    const channel =
      deliveryMethod === "mobile" || deliveryMethod === "email"
        ? deliveryMethod
        : identifier.includes("@")
          ? "email"
          : "mobile";
    let delivered = false;

    if (channel === "email" && admin.admin_email?.trim() && isSmtpConfigured()) {
      const emailResult = await sendPasswordResetEmail({
        to: admin.admin_email,
        name: recipientName,
        resetUrl,
      });
      if (emailResult.ok) {
        delivered = true;
      } else {
        console.error("Password reset email delivery failed:", emailResult.error);
      }
    } else if (channel === "mobile" && admin.admin_mobile?.trim() && isMpsevaConfigured()) {
      const smsResult = await sendPasswordResetSms({
        mobile: admin.admin_mobile,
        name: recipientName,
        resetUrl,
      });
      if (smsResult.ok) {
        delivered = true;
      } else {
        console.error("Password reset SMS delivery failed:", smsResult.error);
      }
    }

    // Remove the unused token if delivery failed in production.
    if (!delivered && process.env.NODE_ENV === "production") {
      admin.password_reset_token_hash = null;
      admin.password_reset_expires = null;
      await admin.save();
    }

    return res.status(200).json({
      success: true,
      message: PASSWORD_RESET_MESSAGE,
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process your request. Please try again later.",
    });
  }
}

export async function forgotPasswordByUsername(req, res) {
  try {
    const { username, captcha } = req.body;

    const captchaValid = await consumeCaptcha(req, captcha);
    if (!captchaValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired security code. Please try again.",
        code: "INVALID_CAPTCHA",
      });
    }

    if (typeof username !== "string" || !username.trim() || username.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid username.",
      });
    }

    const admin = await findAdminByUsername(username);
    const maskedEmail = maskEmail(admin?.admin_email);
    const maskedMobile = maskMobile(admin?.admin_mobile);

    if (!admin || (!maskedEmail && !maskedMobile)) {
      return res.status(200).json({
        success: true,
        message: PASSWORD_RESET_MESSAGE,
      });
    }

    const recoveryRef = createRecoveryContext({
      adminId: admin.admin_id,
      hasEmail: Boolean(maskedEmail),
      hasMobile: Boolean(maskedMobile),
    });

    return res.status(200).json({
      success: true,
      message: PASSWORD_RESET_MESSAGE,
      data: {
        recoveryRef,
        options: {
          email: maskedEmail || null,
          mobile: maskedMobile || null,
        },
      },
    });
  } catch (error) {
    console.error("Username recovery lookup error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to process your request. Please try again later.",
    });
  }
}

export async function deliverUsernamePasswordReset(req, res) {
  try {
    const { recoveryRef, deliveryMethod } = req.body;
    const consumed = consumeRecoveryContext(recoveryRef, deliveryMethod);
    if (!consumed.ok) {
      return res.status(400).json({
        success: false,
        message: consumed.error,
      });
    }

    const admin = await Admin.findOne({
      admin_id: consumed.adminId,
      admin_status: 1,
    });
    if (!admin) {
      return res.status(200).json({
        success: true,
        message: PASSWORD_RESET_MESSAGE,
      });
    }

    const { token } = await createAdminPasswordResetToken(admin);
    const clientUrl = (
      process.env.CLIENT_URL || "http://localhost:5175"
    ).replace(/\/+$/, "");
    const resetUrl =
      `${clientUrl}/reset-password/${encodeURIComponent(token)}`;
    const recipientName = `${admin.admin_fname || ""} ${admin.admin_lname || ""}`.trim();
    let delivered = false;

    if (deliveryMethod === "email" && admin.admin_email?.trim() && isSmtpConfigured()) {
      const emailResult = await sendPasswordResetEmail({
        to: admin.admin_email,
        name: recipientName,
        resetUrl,
      });
      if (emailResult.ok) {
        delivered = true;
      } else {
        console.error("Username recovery email delivery failed:", emailResult.error);
      }
    } else if (deliveryMethod === "mobile" && admin.admin_mobile?.trim() && isMpsevaConfigured()) {
      const smsResult = await sendPasswordResetSms({
        mobile: admin.admin_mobile,
        name: recipientName,
        resetUrl,
      });
      if (smsResult.ok) {
        delivered = true;
      } else {
        console.error("Username recovery SMS delivery failed:", smsResult.error);
      }
    }

    if (!delivered && process.env.NODE_ENV === "production") {
      admin.password_reset_token_hash = null;
      admin.password_reset_expires = null;
      await admin.save();
    }

    return res.status(200).json({
      success: true,
      message: PASSWORD_RESET_MESSAGE,
    });
  } catch (error) {
    console.error("Username recovery delivery error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to process your request. Please try again later.",
    });
  }
}

// Verify a password-reset link before displaying the reset form.
export async function validatePasswordResetToken(req, res) {
  try {
    const { token } = req.params;

    const valid = await isAdminPasswordResetTokenValid(token);

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "This password reset link is invalid or has expired.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Password reset link is valid.",
    });
  } catch (error) {
    console.error("Password reset token validation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to validate the password reset link.",
    });
  }
}

// Save the new password.
export async function resetPassword(req, res) {
  try {
    const { token, password, confirmPassword, captcha } = req.body;

    const captchaValid = await consumeCaptcha(req, captcha);

    if (!captchaValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired security code. Please try again.",
        code: "INVALID_CAPTCHA",
      });
    }

    await completeAdminPasswordReset({
      token,
      password,
      confirmPassword,
    });

    return res.status(200).json({
      success: true,
      message: "Your password has been reset successfully.",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to reset your password.",
    });
  }
}

