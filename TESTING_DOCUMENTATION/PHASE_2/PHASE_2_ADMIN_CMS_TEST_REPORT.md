# NutanCollegeCMS — Phase 2: Complete Admin CMS End-to-End Test Report

**Testing Type:** Browser + API + Regression (Strictly Read-Only)  
**Baseline:** Branch `master`, HEAD `5ed921b`  
**Database:** `nutancollege_cms_test` (Zero records modified)

---

## 1. Module-Wise Coverage Summary

| Module | Browser Route | Status | Evidence |
|---|---|---|---|
| Authentication (Captcha/Login/Me/Reset) | `/login`, `/forgot-password`, `/reset-password/:token` | **PARTIAL** | Live HTTP negative/captcha checks PASS; persistent login/logout not mutated |
| Dashboard | `/admin/dashboard` | **PASS** | Loaded cleanly with SuperAdmin session |
| Profile | `/admin/profile` | **PASS** | Loaded profile details cleanly |
| Change Password | `/admin/change-password` | **PASS** | Form rendered cleanly (not submitted) |
| Admin Menu | `/admin/menu/7` | **PASS** | Create form + hierarchical menu tree loaded |
| Role Management | `/admin/menu/6` | **PASS** | Loaded 4 roles (`Super Admin`, `Administrator`, `Publisher`, `Editor`) |
| Access List | `/admin/menu/8` | **PASS** | Loaded 41 records |
| ACL | `/admin/menu/9` | **PASS** | Loaded 2 records |
| Menu Modules | `/admin/menu/14` | **PASS** | Loaded 21 records |
| Front Menu | `/admin/menu/15` | **PASS** | Loaded cleanly |
| User Management | `/admin/menu/4` | **PASS** | Loaded 6 users (3 Admin, 2 Editor, 1 Super Admin) |
| User & Role Mapping | `/admin/menu/25`, `/admin/user-role-mapping/:userId` | **PASS** | List + all 4 users' View Mapping details + refresh + back nav verified |
| Website Settings | `/admin/menu/3` | **PASS** | Loaded 1 saved configuration record |
| Manage Page & CKEditor 4 | `/admin/menu/5`, `/admin/pages/new` | **PASS** | Loaded 21 bilingual pages; `window.CKEDITOR` `4.25.2-lts (Standard)` verified |
| Manage Modules | `/admin/manage-modules/*` | **PARTIAL** | Unit tests PASS; direct list URLs `/admin/manage-modules/notice-board` & `events` redirect to `/login` (routed via `/admin/menu/:id`) |
| Manage Activity | `/admin/activities` | **PARTIAL** | Unit tests PASS; direct URL `/admin/activities` redirects to `/login` (routed via `/admin/menu/:id`) |
| Front User | `/admin/front-users` | **PARTIAL** | Unit tests PASS; direct URL `/admin/front-users` redirects to `/login` (routed via `/admin/menu/:id`) |
| Master Management & Social Links | `/admin/masters/*`, `/admin/social-links` | **PARTIAL** | Unit tests PASS; unauthenticated API returns 401; browser list via `/admin/menu/:id` |

---

## 2. Role-Based Testing Limitations
- **SuperAdmin:** **VERIFIED** in live browser session.
- **Administrator / Publisher / Editor:** **BLOCKED** in browser (no credentials/sessions provided); verified via `183/183` passing backend unit/integration tests.
