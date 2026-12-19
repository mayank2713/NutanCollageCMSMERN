# NutanCollegeCMS — Phase 1: Complete Application Inventory

**Audit Type:** Strictly Read-Only  
**Baseline:** Branch `master`, HEAD `5ed921b`  
**Database:** `nutancollege_cms_test` (89 MongoDB collections)

---

## 1. Overall Architecture

- **Frontend (`client/`):** React + Vite (`http://localhost:5175`), React Router (`AppRoutes.jsx`) with `React.lazy` code splitting, `AuthContext.jsx`, `ProtectedRoute.jsx`, `AdminLayout`, `PublicLayout`, CKEditor 4 (`RichTextEditor.jsx`), and 16 Axios service modules (`client/src/services/`).
- **Backend (`server/`):** Node.js + Express 5 (`http://localhost:5000`), modular architecture (`server/src/modules/*`), `express-session` + `connect-mongo` (`cms_sessions`), `helmet`, `cors`, `express-rate-limit` (200 req / 15 min on `/api`), `multer` file uploads, `sanitize-html`, `svg-captcha`.
- **Database (`nutancollege_cms_test`):** 89 MongoDB collections (legacy `comm_*`, `tbl_*`, `m_*`, `counters`, `cms_sessions`, `home_features`, and 5 backup collections).

---

## 2. Module & Route Totals

- **Backend Express Routers:** 19 routers + `/api/health` + `/uploads` static mount = **129 endpoints**.
- **Backend Mongoose Model Files:** 27 `.model.js` files.
- **Backend Automated Tests:** 183/183 passing (`npm test`).
- **Frontend Service Modules:** 16 `.js` files in `client/src/services/`.
- **Admin CMS Modules:** 18 functional modules (Auth, Profile, Dashboard, Admin Menu, Menu Modules, Role Management, Access List, ACL, User Management, User & Role Mapping, Master Management, Front Menu, Manage Page, Manage Modules, Website Settings, Manage Activity, Front User, Social Links).
- **Public Website Pages:** 11 distinct public route patterns (`/`, `/search`, `/page/:slug`, `/module/:slug`, `/message-board/:id`, `/whats-new/:id`, `/feedback`, `/department/:id`, `/service/:id`, `/event/:id`, `/:slug` resolver).

---

## 3. Authentication & Authorization Overview

- **Session:** Server-managed `express-session` cookie (`nutan_cms_sid`, `httpOnly: true`).
- **Middlewares:**
  - `authMiddleware`: Checks `req.session.authenticated`, `admin_status === 1`, `auth_token_version`, and `must_change_password` (blocks all routes except `PUT /api/profile/password`).
  - `activePrivilegeMiddleware`: Resolves active role assignment vs. primary role.
  - `superAdminOnlyMiddleware`: Enforces `primary_role_id === 1` (`ROLE_IDS.SUPER_ADMIN`) and active `Role` record.
