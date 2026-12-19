# Authentication Source Audit

**Audit date:** 2026-12-18
**Scope:** Read-only source review of the extracted CodeIgniter application at `C:\Users\SGI\Downloads\NutanCollageCms\`, SQL schema at `C:\Users\SGI\Downloads\nutanclg_db.sql`, and MERN source at `C:\NutanCollageCMS-MERN\`.

## Audit boundaries

- Reviewed source, routes, views, model logic, relevant SQL table definitions, and MERN routes/services.
- Did not attempt a live login, contact an identity/SMS/email provider, connect to a database, or read secret `.env` values/key-file contents.
- The SQL review was limited to schema and field relationships. Seed rows and credentials are intentionally not reproduced.
- During this audit, no application code, database records, or environment configuration were changed. The six audit reports are the only files added for this task; pre-existing worktree changes were left untouched.
- This is a source audit, not a penetration test or a delivery/production verification.

## Executive findings

1. **The two CodeIgniter authentication systems are distinct.** CMS administrators authenticate against `tbl_admin`; registered portal users authenticate against `tbl_users`. Their password formats, identity/session state, recovery, OTP behavior, and account gates differ.
2. **The current MERN `/api/auth` system is CMS-admin-only.** It uses `tbl_admin` and has login/CAPTCHA, lockout, password reset, server sessions, and a self-profile/mobile OTP workflow. `/api/users` is an authenticated CMS user-management API; it is not registered-user authentication.
3. **Credential compatibility is not established.** SQL `tbl_admin.admin_password` stores SHA-256 values, while MERN `authenticateAdmin` requires a bcrypt `password_hash`. No legacy-hash verification/upgrade path was found in the login service. Existing accounts need a deliberate cutover/credential strategy before claiming parity.
4. **CodeIgniter email delivery is not active in the reviewed `sendEmail()` implementation.** It returns `status: TRUE` without invoking the SMTP/PHPMailer methods. Consequently, source success messages are not evidence that reset or verification email was sent.
5. **SMS is environment/provider dependent.** CodeIgniter returns success without sending in development and calls MPSeva outside development. MERN has an MPSeva client for password-reset and profile-mobile OTP, but delivery has not been tested. Neither source audit nor a gateway acceptance response proves the handset received a message.
6. **Current CodeIgniter CMS login OTP is off for the normal password-login path.** `IS_LOGIN_OTP_ENABLED` is `0`, and the ordinary `checkLogin()` OTP branches also have literal `false` guards. An OTP route and conditional SSO path remain in source.
7. **Password expiry is active in the CodeIgniter admin password flow but absent in MERN login.** CodeIgniter checks `last_update_password_date` against `EXPIRYDAYS` (45 days) and redirects to reset.
8. **Profile email verification is incomplete in CodeIgniter UI.** Email OTP controller/AJAX code and modal markup exist, but the reviewed profile view has no rendered `#reGenerateEmailOtp` / `#btnEmailOtpVerify` control to start the flow; its email sender is also a success stub. SSO separately marks an admin email verified.
9. **The MERN registered-user login/recovery, CodeIgniter MP SSO, email verification, and CMS login OTP flows are missing.**
10. **Session policy differs.** CodeIgniter stores a single database login token per admin/registered user; a subsequent login overwrites it, and protected controllers compare it to the session. MERN uses multiple Mongo-backed sessions and an auth-token version; password reset/change invalidates prior sessions, but ordinary login/logout do not revoke all other sessions.

## Source inventory and traced workflows

| Workflow | Original CodeIgniter sources inspected | Current MERN sources inspected | Audit status |
|---|---|---|---|
| CMS admin login/CAPTCHA | `application/controllers/manage/Authuser.php`; `application/models/manage/UserModel.php`; `application/views/admin/login/applogin.php`; `application/helpers/cms_helper.php`; `application/libraries/MY_Form_validation.php`; routes/constants | `client/src/features/auth/Login.jsx`; `client/src/services/authService.js`; `server/src/modules/auth/{auth.routes.js,auth.controller.js,auth.service.js,captcha.controller.js}` | MERN supports username/password/CAPTCHA; credential compatibility and accepted identifiers differ. |
| Failed-login restrictions | `Authuser::ATMPTVAL/ATMPTMINUTE`; `UserModel::login`; SQL `tbl_admin` and `tbl_users` | `auth.service.js`; `admin.model.js` | Similar nominal admin threshold, different fields and lockout implementation. |
| Forgot/reset password | `Authuser::forgot_password/reset_password`; manage `UserModel::getForgotRecord`; admin login views; `Authlocaluser::forgot_password/reset_password`; user model reset queries | `auth.controller.js`; `passwordReset.service.js`; `passwordResetSms.service.js`; React Forgot/Reset screens | Admin flow exists in MERN. Email delivery and registered-user recovery do not. |
| Password expiry | `Authuser::__verifyUserAuth`; `config/constants.php`; `tbl_admin.last_update_password_date` | `auth.service.js`; `admin.model.js` | Original 45-day check is absent from MERN login. |
| CMS login OTP | `Authuser::sso_login/mobileOtpAuth/getAdminOtpCode/updateAuthMobileOtp`; `Ajaxmaster::getLoginOtpAdmin`; OTP view; `IS_LOGIN_OTP_ENABLED` | `auth.routes.js`; `auth.controller.js`; SMS service | Original feature is present but disabled on standard login; MERN has no login OTP. |
| CMS profile/change password | `manage/User.php`; `views/admin/user/profile.php`; `views/admin/user/changepass.php`; `UserModel::updateUserProfile/updateUserHistory` | `profile.routes.js/controller.js/service.js`; Profile/ChangePassword components | MERN has self-profile, password, and mobile-OTP endpoints; no email OTP/photo upload. |
| Registered-user authentication | `Authlocaluser.php`; `user/User.php`; `user/UserModel.php`; `User_Controller.php`; user login/recovery/profile views; routes | MERN `/api/users` front-user management, but no public-user auth service/routes | Authentication/recovery not implemented in MERN. |
| LDAP/MP SSO | `Authuser::ldap/sso_login`; `config/routes.php`; configured key-file dependency | No matching MERN route/service | Not implemented in MERN; external protocol/configuration required. |
| Email/SMS | `core/MY_Controller.php`; email/SMS helpers; `Ajaxmaster.php`; OTP/reset callers | `passwordResetSms.service.js`; no MERN email transport | CodeIgniter email is a no-send stub; SMS depends on environment/provider. |
| Logout/session invalidation | `Admin_Controller::loginTokenAuth`; `User_Controller::checkAuthUser/_checkNewUser`; `Authuser::signout`; `Authlocaluser::logout`; `config/config.php` | `auth.middleware.js`; `auth.controller.js`; Express session setup in `app.js` | Both have server-controlled sessions; global/single-session behavior differs. |

## Workflow conclusions

### CMS administrator login and CAPTCHA

- The admin page renders a six-character CAPTCHA and a hidden per-page `valid` value. Browser JavaScript transforms the password using SHA-256 and the challenge value; `UserModel::login()` computes the corresponding comparison value against the SHA-256 `admin_password`.
- `checkLogin()` validates username, password, and CAPTCHA. The model accepts username, email, or mobile as the identifier even though the view labels the field as username.
- MERN checks the CAPTCHA first, authenticates `admin_username` only, and uses bcrypt `password_hash`. CAPTCHA answers are salted/hashed in the session, single-use, and expire after 20 minutes.
- The MERN login controller regenerates the session ID and stores the authenticated admin/token version. No login OTP follows this route.

### Failed-login restrictions

- CodeIgniter admin and registered-user login define three attempts and a ten-minute check. Admin attempts persist in `admin_failed_login_attempts` / `admin_last_failed_login`; registered-user attempts persist in `user_failed_login_attempts` / `user_last_failed_login`.
- For admin authentication by email/mobile, the failure update filter in `UserModel::login()` uses `admin_username = submitted_identifier`; attempts may therefore fail to increment when the submitted identifier is not the username.
- MERN uses `failed_login_attempts`, `last_failed_login`, and `locked_until` for admins. It does not consult the SQL-backed `admin_failed_login_attempts` counter. Unknown/inactive/legacy-hash accounts get a generic invalid-credentials response and do not increment the stored account counter.

### Forgot/reset and expiry

- Admin recovery accepts email/mobile/username and requires CAPTCHA. It writes `admin_pass_verify_code` and `exp_verify_date`. The reset query accepts a token for 720 minutes, and successful reset stores a SHA-256 password, clears the reset code, and updates `last_update_password_date`.
- The admin email branch is guarded by literal `false`; development treats email as successful and exposes a local reset link. Production attempts SMS if a mobile exists. The result is not proof of actual email/SMS delivery.
- Admin login forces reset after 45 days using `EXPIRYDAYS = 3888000` seconds. MERN reset tokens expire after 12 hours and are hashed/consumed atomically, but MERN does not enforce password age on login.
- Registered-user recovery is separate: its reset query allows 30 minutes and its password form requires at least eight characters. The forgot-password form has no CAPTCHA control and its controller CAPTCHA checks are commented out; the reset form also has no CAPTCHA control. Registered-user delivery and status handling are environment-dependent and incomplete.

### CMS login OTP

- `IS_LOGIN_OTP_ENABLED` is defined as `0`. In normal admin password login, both mobile-verification/OTP branches are additionally guarded by `false`.
- The separate admin OTP page, code-generation methods, and `check-adm-otp-auth` route remain. Code is stored in plaintext in `tbl_admin.login_admin_mobile_otp`; SMS is skipped in development and the OTP can be shown there. Verification requires CAPTCHA but does not check the stored OTP timestamp for expiry.
- The MP SSO path has conditional OTP redirection when the mobile is verified, environment is not development, and the enable flag is nonzero.
- MERN has no OTP challenge between password validation and session creation.

### CMS profile, mobile/email verification, and change password

- CMS profile updates are scoped to the logged-in `admin_id`; first/last name are validated, primary email/mobile are accepted only while blank, and alternate contacts/history are updated. Profile save requires CAPTCHA. Profile and history writes are separate operations in the CodeIgniter model path.
- Admin mobile verification has a visible profile control. `Ajaxmaster::getMobileOtp()` writes a six-digit code to the admin row and sends through the SMS helper outside development. Verification checks the code and admin ID; the “10 minutes” text is not enforced by a timestamp check in `manage/User::updateMobileOtp()`.
- Email OTP storage, AJAX generation, verification controller, JavaScript, and modal exist. However, the reviewed profile markup has no visible element with the JavaScript-bound `reGenerateEmailOtp` or `btnEmailOtpVerify` IDs. The ordinary email delivery helper does not send.
- Admin change password requires CAPTCHA/current password/new/confirmation; it uses SHA-256 storage and the 6–20 character pattern, then redirects to Profile. It does not revoke the existing login token.
- MERN profile GET/PUT, password PUT, and mobile OTP POST routes require an authenticated admin and active privilege. Profile updates are self-only and transaction-backed. Password is bcrypt, and password change/reset increments the auth token version. MERN mobile OTP is session-bound, hashed, ten-minute, rate-limited, and capped at five attempts. MERN email OTP and profile-photo upload are absent.

### Registered-user login and recovery

- `Authlocaluser::checkLogin()` requires CAPTCHA and password, looks up `tbl_users` credentials through `UserModel::login()`, and creates the separate `AUTH_LOCAL_USER` session. The user-type filter is commented out in the normal web-login query.
- `IS_LOGIN_OTP_ENABLED` is currently zero, so the `TRUE && IS_LOGIN_OTP_ENABLED != 0` OTP branch is disabled. If enabled, code is stored on `tbl_users`; non-production paths may expose it to the session message, while production sends SMS and may email the same OTP.
- `User_Controller` checks `IS_LOGED_IN`, active status, the database `user_auth_token`, new-user status, and mobile verification before portal access. The email-verification gate is explicitly disabled with `FALSE &&`.
- Account-unlock UI and AJAX endpoints exist for registered users. The OTP and account data are stored on `tbl_users`; the verification function clears failed attempts. The source does not enforce OTP expiry during verification.
- The registered-user forgot-password and reset forms do not render CAPTCHA controls; corresponding recovery CAPTCHA validation is commented out. By contrast, the registered-user change-password form includes active CAPTCHA UI/validation.
- MERN's Front User module reads/manages `tbl_users` under admin authorization; it does not authenticate these users or provide their login/recovery/OTP flows.

### LDAP/MP SSO

- `Authuser::ldap()` redirects to the external MP SSO endpoint. `sso_login()` expects POSTed `otherAppData`, reads a configured key file, decrypts an AES payload, validates expiry/checksum/status/app code, then maps the SSO ID to an active admin email and builds an admin session.
- The admin login view's LDAP link is commented out. The controller route remains callable through CodeIgniter routing.
- The source uses a fixed IV and MD5 checksum validation around an external encrypted payload. Do not copy this protocol into MERN without an approved MP SSO specification and security design.
- No matching MERN SSO route, callback, key management, or identity mapping was found.

### Email, SMS, logout, and sessions

- CodeIgniter `sendEmail()` reports success for a nonempty recipient without calling its SMTP/PHPMailer implementation. `smsapi()` returns true in development and calls the MPSeva endpoint otherwise; a gateway response code is transport-level evidence only, not handset delivery.
- CodeIgniter admin sessions last 72,000 seconds (20 hours), rotate session IDs every 100 seconds, use HttpOnly cookies, and set Secure when HTTPS is detected. Admin protected controllers compare the session token with the one stored in `tbl_admin`; a new login overwrites the stored token. Logout clears it and destroys the session.
- Registered-user sessions use a different `user_auth_token` stored in `tbl_users`; logout clears it and destroys the session. A new login writes a new token. The frontend account-change alert attempts email/SMS notifications.
- MERN sessions are Mongo-backed with 24-hour TTL/cookie age, HttpOnly, production Secure, and production `SameSite=None`. `auth.middleware` checks account active status and `auth_token_version`. Login regenerates the session ID. Password reset/change invalidates older token versions; logout destroys only the current session, and ordinary new login does not revoke other sessions.

## Detailed comparison and implementation dependencies

The workflow-by-workflow comparison, risk notes, dependencies, and recommended implementation sequence are in:

- [authentication_mern_gap_report.md](./authentication_mern_gap_report.md)
- [authentication_implementation_plan.md](./authentication_implementation_plan.md)

The route maps, persistence-field mapping, and mail/SMS evidence are in:

- [authentication_flow_map.md](./authentication_flow_map.md)
- [authentication_database_mapping.md](./authentication_database_mapping.md)
- [authentication_email_sms_audit.md](./authentication_email_sms_audit.md)
