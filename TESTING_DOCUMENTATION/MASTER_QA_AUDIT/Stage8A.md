# NutanCollegeCMS — Master QA Audit: Phase 8, Stage A
## Read-Only Preflight: Isolated CRUD Testing Environment Preparation

**Role:** Senior QA Engineer, Database Safety Auditor & Test Environment Architect  
**Mode:** Strictly Read-Only (Stage A only; Stage B write testing NOT authorized)  
**Date:** 2026-12-19

---

## 1. Executive Summary
- **Active Database Identity:** Confirmed `MONGODB_URI` in `server/.env` points to `nutancollege_cms_test` (`89` collections).
- **Release Backup Inspection (`C:\NUTANCOLLAGECMS_RELEASE_BACKUPS\NUTANCOLLEGECMS_ACCEPTED_WITH_LIMITATIONS_2026-12-18\`):** **`PARTIAL`**
  - `RELEASE_BASELINE_MANIFEST.md` and `RELEASE_BACKUP_INVENTORY.csv` exist.
  - `mern_source/`, `production_build/`, and `mongodb_dump/nutancollege_cms_test/` are **NOT present** in that directory (likely blocked by sandbox filesystem virtualization during the earlier backup run).
- **Stage B Readiness:** **BLOCKED UNTIL FRESH VERIFIED BACKUP & ISOLATED DB (`nutancollege_cms_phase8_test`) ARE CREATED**.

---

## 2. Git & Project Baseline
- **Branch & HEAD:** `master` @ `5ed921b` (all existing modifications and `TESTING_DOCUMENTATION/` reports preserved untouched).

---

## 3. Existing Database Inventory (`nutancollege_cms_test`)
- **Total Collections:** `89`
- **Key Content & Auth Collections:** `comm_settings`, `comm_social`, `tbl_menus`, `tbl_pages`, `comm_noticeboard`, `comm_events`, `tbl_photo_gallery`, `comm_explore_departments`, `comm_messages`, `comm_feedback`, `tbl_admin`, `tbl_user_previlege_master`, `tbl_admin_privilege`, `tbl_auth_acl`, `tbl_auth_controller_function`, `counters`, `cms_sessions`.

---

## 4. Proposed Isolated Test Environment Plan (For Stage B Approval)
1. **Fresh Verified Dump:** Run `mongodump --db=nutancollege_cms_test --out=...` outside the sandbox (`BypassSandbox: true`) and verify `.bson` + `.metadata.json` files exist on disk.
2. **Isolated Database Creation:** Run `mongorestore --db=nutancollege_cms_phase8_test` from the verified dump so `nutancollege_cms_test` is never mutated.
3. **Isolated Backend Instance:** Point a dedicated Stage B test server process to `nutancollege_cms_phase8_test` (leaving `nutancollege_cms_test` untouched).
4. **Isolated Upload Sandbox:** Use uniquely prefixed `PHASE8_CRUD_*` filenames and delete only test-created records/files after verification.

---

## 5. Safety & Stop Confirmation
- Zero databases, collections, records, `.env` files, or source files were created or modified in Stage A.
- Stopping after Stage A as instructed; awaiting explicit authorization before creating the verified backup / `nutancollege_cms_phase8_test` or starting Stage B.
