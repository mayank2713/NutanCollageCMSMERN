# NutanCollegeCMS — Phase 4: Final Security Audit

**Mode:** Strictly Read-Only  
**Baseline:** `master` @ `5ed921b`

## 1. Authentication & Session Security
- **Session Store:** `express-session` backed by `connect-mongo` (`cms_sessions`, 24h TTL).
- **Cookie Flags:** `nutan_cms_sid`, `httpOnly: true`, `sameSite: "lax"` (dev) / `"none"` (prod), `secure: NODE_ENV === "production"`.
- **Token Version & Forced Password Change:** `authMiddleware` checks `admin_status === 1`, `auth_token_version`, and `must_change_password === true` (blocking all routes except `PUT /api/profile/password`).
- **CAPTCHA & Password Reset:** `svg-captcha` enforced on login and forgot-password (`400 INVALID_CAPTCHA` verified live); invalid reset tokens return `400`.

## 2. Authorization & RBAC
- **SuperAdmin Primary-Role Enforcement:** `superAdminOnlyMiddleware` checks `req.activePrivilege?.primary_role_id === 1` and verifies an active `Role` record (`isdelete: 0`). Switching active role assignments cannot escalate an ordinary account to SuperAdmin.
- **Unauthenticated Access:** All 24 tested protected `GET` endpoints returned `401 Authentication required.` when unauthenticated.

## 3. API, Upload & Error-Handling Security
- **Security Headers & Rate Limiting:** `helmet()` enabled; `express-rate-limit` set to 200 req / 15 min on `/api`; `sanitize-html` used for rich text.
- **Open Security Finding (`ISS-001` — MEDIUM):** `server/src/app.js` lacks a global 4-argument Express error handler, and `/uploads` uses `fallthrough: false`. Live probe `GET /uploads/nonexistent-audit-file-12345.png` returned a `404` HTML Express error page containing `<pre>Error: ENOENT:...`.
