# NutanCollegeCMS — Master QA Audit: Phase 6
## Role-Based Access Control (RBAC), Authorization & Privilege Escalation Security Audit

**Role:** Independent Senior Application Security Engineer, RBAC Auditor & Full-Stack QA Specialist  
**Mode:** Strictly Read-Only (Zero code changes, zero database writes)  
**Date:** 2026-12-19

---

## 1. Executive Summary
- **Overall Security Classification:** **PASS (With Non-SuperAdmin Live Browser Sessions Blocked)**
- **SuperAdmin Primary-Role Enforcement:** **PASS** — `superAdminOnlyMiddleware` checks `req.activePrivilege.primary_role_id === 1` and verifies active `Role` (`id: 1, isdelete: 0`), ensuring SuperAdmin retains full Admin Master authority even when another role assignment is active, and preventing non-SuperAdmin accounts from escalating via role switching.
- **Legacy Assignment ID 19 Protection:** **PASS** — `canActivateMappedAssignment` in `rolePolicy.js` rejects `primaryRoleId: 4, assignmentRoleId: 1, grantorRoleId: 1` (`ASSIGNMENT_GRANT_NOT_AUTHORIZED`), forcing fallback to `resolvePrimaryRole`.
- **Unauthenticated Access:** **PASS** — All 24 tested protected GET endpoints returned `401 Authentication required.` when unauthenticated.
- **Blocked:** Live browser verification of `Administrator` (Role 2), `Publisher` (Role 3), and `Editor` (Role 4) remains `BLOCKED` (no authorized sessions provided; verified via `183/183` backend unit tests and source inspection).

---

## 2. Git Baseline & Safety Restrictions
- **Branch & HEAD:** `master` @ `5ed921b` (all pre-existing modifications preserved untouched).
- **Restrictions:** Zero code changes, zero database writes, zero credentials/cookies/tokens exposed.

---

## 3. Authentication & Session Security
- **Session Store (`server/src/app.js`):** `express-session` + `connect-mongo` (`cms_sessions`, 24h TTL), cookie `nutan_cms_sid` (`httpOnly: true`, `sameSite: "lax"` dev / `"none"` prod, `secure: NODE_ENV === "production"`).
- **Auth Middleware (`server/src/middlewares/auth.middleware.js`):** Verifies `req.session.authenticated`, `admin_status: 1`, `auth_token_version`, and `must_change_password === true` (blocks all routes except `PUT /api/profile/password` with `403 PASSWORD_CHANGE_REQUIRED`).

---

## 4. Admin Master & Role/Mapping Authorization Matrix

| Area / Router | Middleware Chain | SuperAdmin (Role 1) | Administrator (Role 2) | Publisher / Editor | Status |
|---|---|---|---|---|---|
| `/api/menus` | `authMiddleware`, `activePrivilegeMiddleware`, `superAdminOnlyMiddleware` | **200 (Live Browser)** | **403 (Unit Test)** | **403 (Unit Test)** | **PASS** |
| `/api/menu-modules` | `authMiddleware`, `activePrivilegeMiddleware`, `superAdminOnlyMiddleware` | **200 (Live Browser)** | **403 (Unit Test)** | **403 (Unit Test)** | **PASS** |
| `/api/roles` | `authMiddleware`, `activePrivilegeMiddleware`, `superAdminOnlyMiddleware` | **200 (Live Browser)** | **403 (Unit Test)** | **403 (Unit Test)** | **PASS** |
| `/api/access-list` | `authMiddleware`, `activePrivilegeMiddleware`, `superAdminOnlyMiddleware` | **200 (Live Browser)** | **403 (Unit Test)** | **403 (Unit Test)** | **PASS** |
| `/api/acl` | `authMiddleware`, `activePrivilegeMiddleware`, `superAdminOnlyMiddleware` | **200 (Live Browser)** | **403 (Unit Test)** | **403 (Unit Test)** | **PASS** |
| `/api/users` | `authMiddleware`, `activePrivilegeMiddleware`, `requireUserManagementAccess` | **200 (Live Browser)** | **Menu-scoped (Unit Test)** | **403 (Unit Test)** | **PASS** |
| `/api/user-role-mapping` | `authMiddleware`, `activePrivilegeMiddleware` + service scope | **200 (Live Browser)** | **Role-3 targets only (Unit Test)** | **Denied (Unit Test)** | **PASS** |

---

## 5. Final Security Questions (Explicit Answers)
1. **Does SuperAdmin retain full authority based on its database-backed primary role?** **Yes** (`superAdminOnlyMiddleware` checks `req.activePrivilege?.primary_role_id === 1`).
2. **Can an Administrator access SuperAdmin-only APIs directly?** **No** (`superAdminOnlyMiddleware` returns `403`, verified by `superAdminOnly.middleware.test.js` and `role.controller.test.js`).
3. **Can an ordinary user gain SuperAdmin privileges by switching roles?** **No** (`activePrivilege.middleware.test.js` verifies ordinary accounts cannot gain SuperAdmin access by switching roles).
4. **Can an unauthorized legacy assignment grant additional privileges?** **No** (`canActivateMappedAssignment` rejects unauthorized grants such as Assignment ID `19`, falling back to `resolvePrimaryRole`).
5. **Are User Management operations properly role-scoped?** **Yes** (`user.routes.js` + `user.service.js`, verified by `user.routes.test.js` & `user.service.test.js`).
6. **Are User & Role Mapping operations protected on the backend?** **Yes** (`userRoleMapping.routes.js` + `userRoleMapping.service.js` + `rolePolicy.js`).
7. **Can privilege-tree changes be performed by unauthorized roles?** **No** (`/api/roles` is protected by `superAdminOnlyMiddleware`).
8. **Are Admin Master APIs protected independently of frontend navigation?** **Yes** (server-side middleware on all 5 Admin Master routers).
9. **Is there any confirmed IDOR or privilege-escalation vulnerability?** **None confirmed** in read-only inspection and `183/183` automated tests.
10. **Does MERN preserve the intended original CodeIgniter authorization behavior?** **Yes**, while intentionally keeping global `_checkAuthorization` disabled as in the original `Admin_Controller` and enforcing SuperAdmin-only Admin Master protection.
11. **What risks remain unverified because write-based tests were prohibited?** Live browser verification of `Administrator`, `Publisher`, and `Editor` sessions (`BLOCKED`), and live mutation attempts against `POST`/`PUT`/`PATCH`/`DELETE` endpoints (`BLOCKED — WRITE AUTHORIZATION REQUIRED`).

---

## 6. Overall Security Acceptance Recommendation
**PASS (With Non-SuperAdmin Live Browser Sessions Blocked)**. Stopping after Phase 6 as instructed.
