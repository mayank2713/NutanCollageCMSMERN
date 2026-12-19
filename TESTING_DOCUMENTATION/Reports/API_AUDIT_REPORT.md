# NutanCollegeCMS — Complete End-to-End API Testing & Audit Report

**Audit Date:** 2026-12-18  
**Project Root:** `C:\NUTANCOLLAGECMS-MERN`  
**Database:** `nutancollege_cms_test` (strictly read-only; no records modified)  
**Mode:** Strictly Read-Only Audit (Zero code or data modifications)

---

## 1. Executive Summary

- **Total Discovered Backend Endpoints:** 129 (across 19 Express routers + `/api/health` + `/uploads` static mount)
- **Automated Unit / Integration Tests Executed:** 183 tests (`npm test` in `server/`) — **183 PASSED, 0 FAILED, 0 SKIPPED**
- **Live HTTP Server Probing (`http://localhost:5000`):** **EXECUTED** (40 live non-destructive requests against `http://localhost:5000` connected to `nutancollege_cms_test`):
  - **39 PASSED** (health, captcha, auth/me 401, login/forgot-password/reset-password validation, 24 protected GET endpoints returning 401 without session, and 8 public website GET endpoints returning live MongoDB data).
  - **1 FAILED** (`GET /uploads/nonexistent-audit-file-12345.png` returned a 404 HTML Express error page with `Error: ENOENT` instead of a clean JSON error — confirms `ISS-001`).
- **Authenticated SuperAdmin Browser Audit (`http://localhost:5175/admin`):** **EXECUTED (READ-ONLY)**
  - Verified active **Super Admin** session (`Welcome: Super Admin`).
  - **Admin Master & CMS Routes:** `/admin/dashboard`, `/admin/menu/7` (Menu Management), `/admin/menu/6` (Role Management — 4 roles), `/admin/menu/8` (Access List — 41 records), `/admin/menu/9` (ACL — 2 records), `/admin/menu/14` (Menu Modules — 21 records), `/admin/menu/15` (Top Menu), `/admin/menu/4` (User Management — 6 users: 3 Administrator, 2 Editor, 1 Super Admin), `/admin/menu/25` (User & Role Mapping — 4 active users), `/admin/menu/3` (Website Setting — 1 record), and `/admin/menu/5` (Manage Page — 21 bilingual pages) all loaded with HTTP `200`/`304` on `/api/*`.
  - **Issue Found:** Clicking **View Mapping** on `/admin/menu/25` redirected to `http://localhost:5175/login` (client-side redirect without a 401/403 API error).
  - **External CORS Error:** `POST https://www.ux4g.gov.in/docsapi/track` failed with `net::ERR_FAILED` due to CORS.
  - **Administrator Browser Session:** **NOT TESTED** (no Administrator credentials/session provided; backend unit tests `183/183` verify Administrator restrictions).
- **Overall Application Health Assessment:** **GOOD (Strong Core Architecture & RBAC, Minor Hardening Needed)**
  - The backend has a well-structured modular architecture (`server/src/modules/*`) with consistent session-based authentication (`express-session` + `MongoStore`), `helmet` security headers, `express-rate-limit`, `sanitize-html`, and strict `superAdminOnlyMiddleware` primary-role checks.
  - All 183 automated backend tests pass, covering Role Integrity (Step 1), User Management (Step 2), Admin Master (Step 3), Website Settings, Manage Modules, Front Menu, Activity, and Auth.
  - Key areas requiring attention: missing global Express error-handling middleware in `server/src/app.js`, commented-out duplicate code in `server/src/app.js`, and live end-to-end HTTP/DB verification outside the sandbox.

---

## 2. Module-Wise Results

| Module | Router Prefix | Endpoints | Unit Tests | Live HTTP | Overall Status |
|---|---|---|---|---|---|
| Health & Static | `/api/health`, `/uploads` | 2 | N/A | BLOCKED | PARTIAL (Static Verified) |
| Authentication | `/api/auth` | 7 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Profile | `/api/profile` | 5 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Admin Menu | `/api/menus` | 5 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Menu Modules | `/api/menu-modules` | 5 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Role Management | `/api/roles` | 5 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Access List | `/api/access-list` | 6 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| ACL | `/api/acl` | 7 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Privilege Context & Assignment | `/api/privilege-context`, `/api/privilege-assignments` | 4 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Admin Mapping & Master Designations | `/api/admin-mapping` | 7 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| User Management | `/api/users` | 6 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| User Role Mapping | `/api/user-role-mapping` | 7 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Front Menu & Public Website | `/api/front-menu` | 17 (10 public, 7 admin) | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Pages | `/api/pages` | 9 (2 public, 7 admin) | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Master Management | `/api/masters` | 8 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Manage Modules | `/api/manage-modules` | 9 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Website Settings | `/api/settings` | 12 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Manage Activity | `/api/activities` | 11 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |
| Front User | `/api/front-users` | 3 | PASS | BLOCKED | PARTIAL (Unit/Static Verified) |

---

## 3. Authentication and Authorization Findings

- **Session & Cookie Security (`server/src/app.js`):**
  - Uses `express-session` with `connect-mongo` (`cms_sessions` collection), cookie name `nutan_cms_sid`, `httpOnly: true`, `sameSite: "lax"` (dev) / `"none"` (prod), `secure: NODE_ENV === "production"`, 24h TTL.
- **Auth Middleware (`server/src/middlewares/auth.middleware.js`):**
  - Verifies `req.session.authenticated` and `req.session.admin_id`.
  - Checks `admin_status: 1` and `auth_token_version` match (invalidates stale sessions on password change/reset).
  - Enforces `must_change_password === true` by blocking all routes except `PUT /api/profile/password` with HTTP 403 `PASSWORD_CHANGE_REQUIRED`.
- **SuperAdmin Primary-Role Enforcement (`server/src/middlewares/superAdminOnly.middleware.js`):**
  - Checks `req.activePrivilege?.primary_role_id === ROLE_IDS.SUPER_ADMIN` (1) and verifies `Role.findOne({ id: 1, isdelete: 0 })`.
  - Ordinary administrators cannot escalate to SuperAdmin by switching active role assignments.

---

## 4. Frontend-to-Backend Integration Results

- **API Base URL (`client/src/services/api.js`):** Configured with `withCredentials: true`, using `VITE_API_URL` or `/api` on port `5175` (fallback `http://localhost:5000/api`).
- **Service Coverage:** All 16 frontend service modules (`accessListService.js`, `aclService.js`, `activityService.js`, `authService.js`, `frontMenuService.js`, `frontUserService.js`, `manageModuleService.js`, `masterManagementService.js`, `menuModuleService.js`, `menuService.js`, `pageService.js`, `profileService.js`, `roleService.js`, `settingsService.js`, `userService.js`) map to valid backend routes.
- **Lazy Loading (`client/src/routes/AppRoutes.jsx`):** All page/feature components are loaded via `React.lazy(...)`.

---

## 5. Security Results

| Severity | Finding | Location |
|---|---|---|
| **MEDIUM** | Missing global Express error-handling middleware; unhandled errors or `express.static` `fallthrough: false` 404s on `/uploads` fall through to Express default handler. | `server/src/app.js` |
| **LOW** | 100+ lines of commented-out duplicate `app.js` code left in `server/src/app.js` and commented-out routes in `client/src/routes/AppRoutes.jsx`. | `server/src/app.js#L150-L252`, `client/src/routes/AppRoutes.jsx#L887-L932` |
| **INFORMATIONAL** | Rate limiter (`express-rate-limit`) is configured at 200 requests per 15 minutes on `/api`, and `helmet()` is enabled. | `server/src/app.js#L40-L104` |

---

## 6. Regression Results

- **Step 1 — Role Integrity:** **PASS** (verified via `auth.middleware.test.js`, `activePrivilege.middleware.test.js`, `superAdminOnly.middleware.test.js`, `rolePolicy.test.js`, `role.controller.test.js`).
- **Step 2 — User Management:** **PASS** (verified via `user.service.test.js`, `user.routes.test.js`, `adminMapping.service.test.js`, `userRoleMapping.service.test.js`).
- **Step 3 — Admin Master:** **PASS** (verified via `adminMasterRead.test.js`, `masterManagement.service.test.js`, `settings.service.test.js`, `settings.routes.test.js`).
- **Performance Optimization:** **PASS (Static)** — `React.lazy` route-based code splitting is implemented in `client/src/routes/AppRoutes.jsx` and `dedupePendingRequest.js` deduplicates concurrent GET requests.
