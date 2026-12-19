# NutanCollegeCMS — OTP Service Requirement Audit

**Audit Type:** Strictly Read-Only Source Code & Schema Investigation  
**Date:** 2026-12-19  
**Original CodeIgniter Source:** `C:\Users\SGI\Downloads\NutanCollageCms\`  
**Original SQL Export:** `C:\Users\SGI\Downloads\nutanclg_db.sql`  
**MERN Project Root:** `C:\NUTANCOLLAGECMS-MERN\`  

---

## 1. Executive Summary

An end-to-end, read-only audit of the original CodeIgniter CMS, its SQL schema, and the migrated MERN application reveals:

1. **Legacy CodeIgniter had partial OTP/SMS infrastructure:** It defined `IS_LOGIN_OTP_ENABLED` (`0` = disabled), `TBL_ADMIN_OTP_VERIFICATION`, `TBL_USER_OTP_VERIFICATION`, `M_SMS_TEMPLATE`, and `VENDOR_MOBILE_VERIFICATION` in `application/config/constants.php`, along with OTP routes (`otp-auth`, `check-adm-otp-auth`, `user/mobile-verify`, `user/check-mobile-otp`, `user/check-front-mobile-otp`) and `Ajaxmaster::getMobileOtp` for forgot-password OTP.
2. **MERN currently has no OTP service:** The MERN application has **no** OTP generation, storage, verification, or resend endpoints. However, it **already has** a working **MPSeva DLT SMS Gateway** integration in `server/src/modules/auth/passwordResetSms.service.js` (`sendMpsevaSms`, `smsservicetype: "otpmsg"`), currently used only to send password-reset URLs in production.
3. **Recommended Approach:** Instead of implementing separate OTP logic per module, build **one centralized, reusable OTP service** (`otp.service.js` + `otp_verifications` collection) that reuses `sendMpsevaSms` for SMS delivery and supports pluggable email/SMS channels.

---

## 2. Original CMS OTP / SMS Implementation Findings

### Configuration & Constants (`application/config/constants.php`)
- `IS_LOGIN_OTP_ENABLED` (line 243): Defined as `0` (`0 = Disabled Else Enable`).
- `TBL_ADMIN_OTP_VERIFICATION` (`tbl_admin_otp_verification`, line 183): Admin OTP verification table.
- `TBL_USER_OTP_VERIFICATION` (`tbl_user_otp_verification`, line 189): Non-admin user OTP verification table.
- `M_SMS_TEMPLATE` (`m_sms_template`, line 181): DLT SMS template table.
- `VENDOR_MOBILE_VERIFICATION` (`vendor_mobile_verification`, line 168): Vendor mobile verification table.

### Routes (`application/config/routes.php`)
- **Admin Login OTP:** `$route['otp-auth'] = "manage/Authuser/mobileOtpAuth"` (line 69), `$route['check-adm-otp-auth'] = "manage/Authuser/updateAuthMobileOtp"` (line 70).
- **Admin Forgot/Reset Password:** `$route['manage/forgot-pwd']`, `$route['manage/reset-password']` (lines 56–59).
- **Front/Local User OTP & Verification:** `$route['user/mobile-verify']`, `$route['user/check-mobile-otp']`, `$route['user/check-front-mobile-otp']`, `$route['user/resend-verification']` (lines 84–93).

### Controllers & SMS Gateway
- `application/controllers/Ajaxmaster.php`:
  - `getMobileOtp` (line 1142): Forgot-password OTP generation and SMS dispatch.
  - Admin & user mobile/email verification AJAX handlers (lines 881–1128, 1790–1910, 2773–2896).
- `application/core/MY_Controller.php` & `application/controllers/Feedback.php`:
  - `post_to_url` / `curl_init` helpers for outbound HTTP/SMS calls.

---

## 3. Controllers & Workflows Inspected

- **CodeIgniter:** `application/config/constants.php`, `application/config/routes.php`, `application/controllers/Ajaxmaster.php`, `application/controllers/Feedback.php`, `application/core/MY_Controller.php`, `application/controllers/manage/Authuser.php`, `application/controllers/manage/User.php`, `application/controllers/manage/UserRoleMapping.php`, `application/controllers/user/Authlocaluser.php`.
- **MERN Backend:** `server/src/modules/auth/auth.controller.js`, `server/src/modules/auth/passwordResetSms.service.js`, `server/src/modules/auth/passwordReset.service.js`.
- **MERN Frontend:** `client/src/features/auth/AuthContext.jsx`, `Login.jsx`, `ForgotPassword.jsx`, `ResetPassword.jsx`, `ChangePassword.jsx`, `Profile.jsx`.

---

## 4. Relevant Database Tables & Fields

### Original SQL (`C:\Users\SGI\Downloads\nutanclg_db.sql`)
- **`tbl_admin_otp_verification`** (lines 12751–12762): `id`, `fk_module_id`, `fk_sms_template_id`, `mobile`, `verification_code`, `verification_time`, `verification_code_status`, `registration_status`, `created_date`, `created_by`.
- **`tbl_user_otp_verification`** (lines 16062–16070): `id`, `otp_type`, `fk_user_id`, `otp`, `otp_datetime`, `otp_verfication_status`, `otp_verification_datetime`.
- **`m_sms_template_bk`** (line 10346): Legacy SMS template storage.
- **`tbl_admin`** (line 10922), **`tbl_users`** (line 15917), **`comm_feedback`** (line 809: `feedback_email`, `feedback_mobile`), **`comm_contact`** (line 594: `email_address`, `contact_number`).

---

## 5. Existing MERN OTP / SMS Functionality

| Capability | Status in MERN | Evidence |
|---|---|---|
| MPSeva DLT SMS Gateway | **Implemented** | `server/src/modules/auth/passwordResetSms.service.js` (`sendMpsevaSms`, `smsservicetype: "otpmsg"`, SHA-512 signature) |
| Forgot Password SMS Link | **Implemented** | `auth.controller.js` (`forgotPassword` calls `sendPasswordResetSms`) |
| Password Reset Token | **Implemented** | `passwordReset.service.js` (`createAdminPasswordResetToken`, `completeAdminPasswordReset`) |
| OTP Generation / Hashing | **Missing** | No OTP service or model exists |
| OTP Verification / Attempts | **Missing** | No verification endpoint or attempt counter |
| Login 2FA / Mobile OTP | **Missing** | `login` in `auth.controller.js` uses username/password + CAPTCHA + session |
| Environment Variables | **Partial** | `server/.env` has `PORT`, `NODE_ENV`, `CLIENT_URL`, `MONGODB_URI`, `SESSION_SECRET`; `MPSEVA_SMS_*` vars are referenced in code but not set in `.env` |

---

## 6. Workflow-by-Workflow OTP Recommendation Matrix

| Workflow | Original CMS Support | MERN Support | OTP Recommendation | Channel | Priority |
|---|---|---|---|---|---|
| **Forgot Password** | Yes (`getMobileOtp` + reset link) | Token link via SMS (`sendPasswordResetSms`) | **MANDATORY OTP** (or keep signed reset link + optional OTP) | SMS (primary) / Email | **P0** |
| **Change Registered Mobile** | Yes (`Ajaxmaster` mobile verify) | No OTP | **MANDATORY OTP** (verify new mobile before saving) | SMS | **P1** |
| **Admin Login (2FA)** | Config flag (`IS_LOGIN_OTP_ENABLED = 0`) | Password + CAPTCHA + Session | **OPTIONAL OTP** (configurable per role/SuperAdmin) | SMS / Email | **P1** |
| **Change Password (Logged-in)** | Password-based | Password-based (`ChangePassword.jsx`) | **NOT REQUIRED** (current password already required) | — | **P3** |
| **Add Admin / User** | Admin-created with temp password | Admin-created with temp password + forced first-login change | **NOT REQUIRED** (optional welcome/activation OTP) | SMS / Email | **P2** |
| **User & Role Mapping** | Admin-controlled (`UserRoleMapping`) | SuperAdmin/Admin RBAC-controlled | **NOT REQUIRED** (internal RBAC action; audit-logged) | — | **P3** |
| **Public Feedback** | CAPTCHA + `comm_feedback` | CAPTCHA + `POST /api/front-menu/public/feedback` | **NOT REQUIRED** (CAPTCHA sufficient; OTP adds friction) | — | **P3** |
| **Public Enquiry / Contact** | Static contact directory (`comm_contact`) | Static contact directory | **NOT REQUIRED** | — | **P3** |

---

## 7. Mandatory, Optional, and Not-Required Classifications

### MANDATORY OTP
1. **Forgot Password (SMS OTP):**
   - **Why:** Prevents unauthorized password resets if an email or reset link is intercepted, and matches legacy `getMobileOtp`.
   - **Who:** Any active admin/user requesting password reset.
   - **Unlocked Action:** Allows setting a new password.
   - **Fallback:** Admin-assisted password reset by SuperAdmin if mobile is inaccessible.
2. **Change Registered Mobile Number:**
   - **Why:** Prevents account lockout or hijacking of future SMS resets.
   - **Who:** Authenticated user updating `admin_mobile`.
   - **Unlocked Action:** Persists the new verified mobile number.
   - **Fallback:** SuperAdmin override in User Management.

### OPTIONAL OTP
1. **Admin Login 2FA:**
   - **Why:** Adds strong second-factor protection for SuperAdmin/Administrator accounts without blocking normal workflows if disabled via `IS_LOGIN_OTP_ENABLED` env flag.
   - **Channel:** SMS (or Email).

### NOT REQUIRED
- **Change Password (Authenticated):** Current password verification is already enforced.
- **Add Admin/User & User Role Mapping:** Internal RBAC-protected administrative actions; OTP would add unnecessary friction.
- **Public Feedback:** Already protected by server-side CAPTCHA; OTP would discourage public submissions.

---

## 8. Security Requirements (Recommended Defaults)

- **OTP Format & Storage:** 6-digit numeric OTP, stored **only as a cryptographic hash** (HMAC-SHA256 or bcrypt) — never plaintext.
- **Expiry:** 5 minutes (`300s`) TTL; auto-expire via MongoDB TTL index.
- **Max Attempts:** Maximum **5** failed verification attempts per OTP, then invalidate.
- **Resend Cooldown:** **60 seconds** between resend requests; max **3–5** resends per 15 minutes.
- **Rate Limiting:** Per-mobile, per-account, and per-IP rate limits to prevent SMS bombing.
- **Replay & Invalidation:** Single-use; mark `verified_at` / delete immediately upon successful verification.
- **Enumeration Protection:** Return generic responses on Forgot Password (`"If an active account matches..."`).
- **Session Binding:** Bind OTP verification to `purpose` (`forgot_password`, `change_mobile`, `login_2fa`) and `admin_id`/session.
- **Audit Logging:** Log OTP request, verification success/failure, and lockouts to `tbl_admin_activity_log` (without logging the OTP code).

---

## 9. Recommended Centralized OTP Service Architecture

Create a single reusable module `server/src/modules/otp/`:
- `otp.model.js`: Mongoose model for `otp_verifications` collection.
- `otp.service.js`: `requestOtp({ purpose, target, channel, userId, meta })`, `verifyOtp({ purpose, target, code, userId })`, `invalidateOtp(...)`.
- `sms.provider.js`: Extract `sendMpsevaSms` from `passwordResetSms.service.js` into a shared SMS provider so both `passwordReset` and `otp.service.js` reuse it.

---

## 10. Proposed Backend APIs

- `POST /api/otp/request` — Request an OTP for a given `purpose` (authenticated or public-safe for `forgot_password` with CAPTCHA).
- `POST /api/otp/verify` — Verify an OTP and return a short-lived verification token or mark the session/action verified.
- `POST /api/otp/resend` — Resend OTP subject to 60s cooldown and rate limits.

---

## 11. Proposed Frontend Integration Points

- `client/src/features/auth/ForgotPassword.jsx`: Add optional/mandatory OTP input step before `ResetPassword`.
- `client/src/features/auth/Login.jsx`: Conditionally render OTP step when `requiresOtp: true` is returned by `/api/auth/login`.
- `client/src/features/auth/Profile.jsx`: Trigger OTP verification modal when `admin_mobile` is changed.

---

## 12. Database Requirements

New MongoDB collection: **`otp_verifications`**
- Fields: `purpose`, `channel` (`sms` | `email`), `target` (mobile/email), `user_id`, `code_hash`, `attempts`, `max_attempts`, `expires_at` (with TTL index `{ expires_at: 1 }, { expireAfterSeconds: 0 }`), `verified_at`, `created_at`.

---

## 13. Third-Party SMS Gateway Requirements

- **Gateway:** MPSeva DLT SMS Gateway (`https://msdgweb.mgov.gov.in/esms/sendsmsrequestDLT`), already integrated in `passwordResetSms.service.js`.
- **Required Env Vars:** `MPSEVA_SMS_USERNAME`, `MPSEVA_SMS_PASSWORD_SHA1`, `MPSEVA_SMS_KEY_SUFFIX`.
- **DLT Template:** Register/approve a DLT template ID for numeric OTP messages (e.g., `"Your Nutan College CMS OTP is {#var#}. Valid for 5 minutes."`).

---

## 14. Prioritized Implementation Roadmap

1. **Phase 1 (P0):** Extract `sendMpsevaSms` into shared `sms.provider.js`, build centralized `otp.service.js` + `otp_verifications` model, and integrate with **Forgot Password** (if OTP-based reset is preferred over link-based reset).
2. **Phase 2 (P1):** Integrate **Change Registered Mobile** OTP verification in `Profile.jsx` / `profile.service.js`.
3. **Phase 3 (P1/P2):** Add configurable **Admin Login 2FA** (`IS_LOGIN_OTP_ENABLED` env flag) for SuperAdmin/Administrator roles.

---

## 15. Questions Requiring User Decisions

1. **Forgot Password:** Do you want to replace the current SMS reset-URL link with a 6-digit OTP, or keep the reset-URL link and add OTP as an extra step?
2. **Admin Login 2FA:** Should Login OTP be enabled for all roles, SuperAdmin only, or remain disabled (`0`) by default?
3. **DLT Template & Credentials:** Are the MPSeva DLT credentials (`MPSEVA_SMS_*`) and an approved OTP DLT template ID available for production?
