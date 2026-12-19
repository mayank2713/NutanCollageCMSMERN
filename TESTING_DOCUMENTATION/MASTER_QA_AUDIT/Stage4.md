# NutanCollegeCMS — Master QA Audit: Phase 4 (Department Detail Investigation & CodeIgniter-to-MERN Parity Audit)

**Role:** Independent Senior QA Engineer, Legacy CodeIgniter Migration Auditor & MERN Application Analyst  
**Mode:** Strictly Read-Only (Zero code changes, zero database writes)  
**Target Defect:** `DEF-P3-001`  
**Date:** 2026-12-19

---

## 1. Executive Summary
- **`DEF-P3-001` Status:** **CLOSED — NOT A DEFECT (TEST ROUTE MISMATCH)**
- **Finding:** The original CodeIgniter application (`Exploredepartments.php`) supports individual department detail pages (`view($enc_id)`), and the MERN application **faithfully migrates this** using `/explore-departments/did/:id` and `/departments/did/:id` (`AppRoutes.jsx` lines 116–120, `PublicModulePage.jsx` line 1137, `PublicDepartmentDetailPage.jsx`).
- **Why Phase 3 saw minimal content on `/department/1`:** `/department/:id` is not a registered route in `AppRoutes.jsx`, so manual navigation to `/department/1` fell through to the dynamic `/:slug` resolver (`PublicRouteRedirect`).
- **Live Verification of Actual Route (`/explore-departments/did/1`):**
  - `GET /api/front-menu/public/record/explore-departments/1` → `200 OK`
  - `<h1>` = `"Faculty of Science"`, image loaded (`imgLoaded: true`), formatted HTML (`6` `h2`/`p`/`ul` elements, `hasRawTags: false`), zero console/network errors.

---

## 2. Git Baseline & Working Tree
- **Branch & HEAD:** `master` @ `5ed921b` (all pre-existing modifications and untracked reports preserved untouched).

---

## 3. Original CodeIgniter & SQL Findings
- **Controller:** `C:\Users\SGI\Downloads\NutanCollageCms\application\controllers\Exploredepartments.php`
  - `index()`: Queries `comm_explore_departments` (`status = 1, is_delete = 0, is_archive = 0`, ordered by `order_preference ASC, id ASC`) → renders `public/exploredepartments/index`.
  - `view($enc_id = NULL)`: Decrypts `$enc_id` to numeric `id`, queries `comm_explore_departments` (`id = (int)$id, status = 1, is_delete = 0`) → renders `public/exploredepartments/view`.

---

## 4. MERN Frontend, Backend & Browser Verification
- **Listing (`PublicModulePage.jsx` line 1137):** Department cards link to `/explore-departments/did/${encodeURIComponent(record.id)}` (`/explore-departments/did/1`, `/2`, `/3`, etc.).
- **Routes (`AppRoutes.jsx` lines 115–120):** `/explore-departments`, `/explore-departments/did/:id`, `/explore-departments/did/*`, `/departments`, `/departments/did/:id`, `/departments/did/*` → `PublicDepartmentDetailPage`.
- **Detail API (`PublicDepartmentDetailPage.jsx` line 25):** Calls `GET /api/front-menu/public/record/explore-departments/:id` (`200 OK` verified live for ID `1`).

---

## 5. Original-to-MERN Feature Parity Comparison

| Feature | Original CodeIgniter | MERN Implementation | Result |
|---|---|---|---|
| Department listing | `Exploredepartments::index()` (`comm_explore_departments`) | `/explore-departments` & `/module/explore-departments` (`PublicModulePage.jsx`) | **PASS** |
| Department cards | Clickable links to detail view | `Link to="/explore-departments/did/${record.id}"` | **PASS** |
| Department detail route | `Exploredepartments::view($enc_id)` | `/explore-departments/did/:id` & `/departments/did/:id` | **PASS** |
| Department detail content | `public/exploredepartments/view` | `PublicDepartmentDetailPage.jsx` (`<h1>Faculty of Science</h1>`, formatted HTML) | **PASS** |
| Department images | `uploads/exploredepartments/*` | `getPublicAssetPath("uploads/exploredepartments", record.image)` (loaded) | **PASS** |
| English/Hindi content | `title_en`/`title_hi`, `description_en`/`description_hi` | `getLocalizedValue(record, ..., language)` | **PASS** |
| Record identification | Numeric `id` | Numeric `record.id` | **PASS** |
| Not-found behavior | Redirect with flash message | Error alert `"Department not found."` | **PASS** |

---

## 6. Final Defect Decision (Explicit Answers)
1. **Did the original CodeIgniter application support individual department detail pages?** **Yes** (`Exploredepartments::view($enc_id)`).
2. **Should MERN department cards link to individual detail pages?** **Yes**, and they already do (`/explore-departments/did/1`, `/2`, `/3`, etc.).
3. **Is `/department/:id` the correct migrated URL?** **No.** The migrated URLs in `AppRoutes.jsx` are `/explore-departments/did/:id` and `/departments/did/:id`.
4. **Does the MongoDB collection contain the required detail data?** **Yes** (`comm_explore_departments` returns full detail records via `/api/front-menu/public/record/explore-departments/1`).
5. **Is the issue caused by frontend, backend, routing, data, or missing migration?** **None of the above — it was a test-route mismatch** (Phase 3 tested `/department/1` instead of `/explore-departments/did/1`).
6. **What is the minimum source-faithful correction required?** **None required for CodeIgniter parity.** (Optionally, `/department/:id` could be added as a convenience alias if desired, though not present in CodeIgniter.)
7. **What regression tests should be performed after any future route alias?** Verify `/explore-departments/did/:id`, `/departments/did/:id`, and `/department/:id` all render `PublicDepartmentDetailPage` in English and Hindi.

---

## 7. Updated Defect Register & Final Acceptance
- **`DEF-P3-001`:** **CLOSED** (Test route mismatch; `/explore-departments/did/1` verified **PASS** live).
- **`DEF-P2-002` (Low — Third-Party):** `ux4g.gov.in/docsapi/track` CORS `net::ERR_FAILED` (Open).
- **Final Acceptance Recommendation:** Public Department listing and detail functionality is **PASS — MIGRATION PARITY VERIFIED**. Stopping after Phase 4 as instructed.
