import crypto from "node:crypto";
import Admin from "../admin/admin.model.js";
import { consumeCaptcha } from "../auth/captcha.controller.js";
import { sendMobileVerificationOtp } from "../auth/passwordResetSms.service.js";
import {
  changeOwnPassword,
  getOwnProfile,
  updateOwnProfile,
} from "./profile.service.js";

const OTP_LIFETIME_MS = 10 * 60 * 1000;
const OTP_RESEND_DELAY_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function profileAdminId(req) {
  return Number(req.user?.admin_id);
}

function otpHash(code, salt) {
  return crypto
    .createHmac("sha256", process.env.SESSION_SECRET)
    .update(`${salt}:${code}`)
    .digest("hex");
}

function sameHash(left, right) {
  const leftBuffer = Buffer.from(String(left ?? ""), "hex");
  const rightBuffer = Buffer.from(String(right ?? ""), "hex");

  return (
    leftBuffer.length === rightBuffer.length &&
    leftBuffer.length > 0 &&
    crypto.timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function sendError(res, error) {
  if (error.code === "PROFILE_VALIDATION_ERROR") {
    return res.status(422).json({
      success: false,
      message: error.message,
      errors: error.fieldErrors,
    });
  }

  if (error.code === "SMS_DELIVERY_UNAVAILABLE") {
    return res.status(503).json({
      success: false,
      message: error.message,
      code: error.code,
    });
  }

  if (error.code === "DUPLICATE_PROFILE_CONTACT") {
    return res.status(409).json({
      success: false,
      message: error.message,
    });
  }

  if (error.code === "CURRENT_PASSWORD_INVALID") {
    return res.status(400).json({
      success: false,
      message: error.message,
      errors: { currentPassword: error.message },
    });
  }

  if (error.code === "PASSWORD_CHANGE_CONFLICT") {
    return res.status(409).json({
      success: false,
      message: error.message,
    });
  }

  if (error.message === "Authenticated profile was not found.") {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }

  console.error("Profile request failed:", error);
  return res.status(500).json({
    success: false,
    message: "Unable to complete the profile request.",
  });
}

export async function getProfile(req, res) {
  try {
    const profile = await getOwnProfile(
      profileAdminId(req),
      req.activePrivilege?.role_name
    );

    return res.status(200).json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function updateProfile(req, res) {
  try {
    const captchaValid = await consumeCaptcha(req, req.body?.captcha);
    if (!captchaValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired security code. Please refresh and try again.",
        code: "INVALID_CAPTCHA",
      });
    }

    await updateOwnProfile({
      adminId: profileAdminId(req),
      payload: req.body ?? {},
    });

    const profile = await getOwnProfile(
      profileAdminId(req),
      req.activePrivilege?.role_name
    );

    return res.status(200).json({
      success: true,
      message: "Profile successfully updated.",
      data: { profile },
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function changePassword(req, res) {
  try {
    const captchaValid = await consumeCaptcha(req, req.body?.captcha);
    if (!captchaValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired security code. Please refresh and try again.",
        code: "INVALID_CAPTCHA",
      });
    }

    const nextTokenVersion = await changeOwnPassword({
      adminId: profileAdminId(req),
      payload: req.body ?? {},
    });

    req.session.auth_token_version = nextTokenVersion;
    await saveSession(req);

    return res.status(200).json({
      success: true,
      message: "Password successfully updated.",
      data: {
        must_change_password: false,
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function requestMobileOtp(req, res) {
  try {
    const adminId = profileAdminId(req);
    const admin = await Admin.findOne({
      admin_id: adminId,
      admin_status: 1,
    }).select("admin_mobile admin_mobile_verification_status");

    if (!admin || !String(admin.admin_mobile ?? "").trim()) {
      return res.status(400).json({
        success: false,
        message: "Save a mobile number in your profile before requesting verification.",
      });
    }

    if (Number(admin.admin_mobile_verification_status) === 1) {
      return res.status(409).json({
        success: false,
        message: "This mobile number is already verified.",
      });
    }

    const previousChallenge = req.session.profileMobileOtp;
    if (
      previousChallenge?.adminId === adminId &&
      previousChallenge.mobile === admin.admin_mobile &&
      Date.now() < previousChallenge.resendAfter
    ) {
      return res.status(429).json({
        success: false,
        message: "Please wait before requesting another verification code.",
      });
    }

    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    const delivery = await sendMobileVerificationOtp({
      mobile: admin.admin_mobile,
      code,
    });

    if (!delivery.sent) {
      return res.status(503).json({
        success: false,
        message: "Mobile verification SMS is not available in this environment.",
        code: "SMS_DELIVERY_UNAVAILABLE",
      });
    }

    const salt = crypto.randomBytes(16).toString("hex");
    req.session.profileMobileOtp = {
      adminId,
      mobile: admin.admin_mobile,
      salt,
      answerHash: otpHash(code, salt),
      expiresAt: Date.now() + OTP_LIFETIME_MS,
      resendAfter: Date.now() + OTP_RESEND_DELAY_MS,
      attemptsRemaining: MAX_OTP_ATTEMPTS,
    };
    await saveSession(req);

    return res.status(200).json({
      success: true,
      message: "Verification code sent to your registered mobile number.",
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function verifyMobileOtp(req, res) {
  try {
    const challenge = req.session.profileMobileOtp;
    const suppliedCode = String(req.body?.otp ?? "").trim();
    const adminId = profileAdminId(req);

    if (
      !challenge ||
      challenge.adminId !== adminId ||
      Date.now() > challenge.expiresAt
    ) {
      delete req.session.profileMobileOtp;
      await saveSession(req);
      return res.status(400).json({
        success: false,
        message: "The verification code is invalid or expired. Request a new code.",
      });
    }

    if (!/^\d{6}$/.test(suppliedCode)) {
      return res.status(422).json({
        success: false,
        message: "Enter the 6-digit verification code.",
        errors: { otp: "Enter the 6-digit verification code." },
      });
    }

    if (!sameHash(challenge.answerHash, otpHash(suppliedCode, challenge.salt))) {
      challenge.attemptsRemaining -= 1;
      if (challenge.attemptsRemaining <= 0) {
        delete req.session.profileMobileOtp;
      }
      await saveSession(req);

      return res.status(challenge.attemptsRemaining <= 0 ? 429 : 400).json({
        success: false,
        message:
          challenge.attemptsRemaining <= 0
            ? "Too many incorrect attempts. Request a new verification code."
            : "Please enter the correct verification code.",
      });
    }

    const updateResult = await Admin.updateOne(
      {
        admin_id: adminId,
        admin_status: 1,
        admin_mobile: challenge.mobile,
      },
      {
        $set: {
          admin_mobile_verification_status: 1,
          admin_mobile_verification_code: "",
          admin_mobile_verification_date: new Date(),
        },
      }
    );

    delete req.session.profileMobileOtp;
    await saveSession(req);

    if (!updateResult.matchedCount) {
      return res.status(409).json({
        success: false,
        message: "The profile mobile number changed. Request a new verification code.",
      });
    }

    const profile = await getOwnProfile(
      adminId,
      req.activePrivilege?.role_name
    );
    return res.status(200).json({
      success: true,
      message: "Mobile number successfully verified.",
      data: { profile },
    });
  } catch (error) {
    return sendError(res, error);
  }
}
