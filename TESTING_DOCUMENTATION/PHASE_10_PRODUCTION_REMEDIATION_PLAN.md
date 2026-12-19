# NutanCollegeCMS — Phase 10: Production Blocker Verification & Remediation Plan

**Role:** Senior Production Engineer, Application Security Reviewer & Independent QA Lead  
**Mode:** Strictly Read-Only (Investigation & Planning Only; Zero implementation)  
**Date:** 2026-12-19

---

## 1. Executive Summary
All Phase 9 production blockers and maintenance risks were independently verified:
- **`PROD-BLK-001` (`CONFIRMED` — P0):** `app.set("trust proxy", ...)` is absent in `server/src/app.js`, while `session.cookie.secure` is `true` in `NODE_ENV=production`. Behind an HTTPS reverse proxy (e.g., Nginx), `req.secure` evaluates to `false`, breaking session cookies and causing `express-rate-limit` to group all clients under the proxy IP.
- **`PROD-BLK-002` (`CONFIRMED` — P0):** `C:\NUTANCOLLAGECMS_RELEASE_BACKUPS\NUTANCOLLEGECMS_ACCEPTED_WITH_LIMITATIONS_2026-12-18\` exists (no space; the spaced path does not exist) and contains only `RELEASE_BASELINE_MANIFEST.md` and `RELEASE_BACKUP_INVENTORY.csv`. `mern_source/`, `production_build/`, and `mongodb_dump/` are missing, and restore has never been tested.
- **`PROD-BLK-003` (`CONFIRMED` — P0):** Production MongoDB, `.env` secrets, HTTPS/TLS reverse proxy, SPA fallback (`try_files $uri /index.html;`), and persistent `server/uploads/` volume are not yet provisioned.
- **`PROD-MED-001` (`CONFIRMED` — P1):** `server/src/server.js` lacks `SIGTERM`/`SIGINT` graceful shutdown and `unhandledRejection` handling.
- **`QA-CK-EOL` (`CONFIRMED` — P2):** `ckeditor4@4.22.1` is EOL (`moderate` direct advisory `<=4.24.0`). `cross-spawn` (`critical`, transitive) and `minimatch` (`low`, transitive) are dev/build-only dependencies not bundled into browser JS.
- **`DEF-P5-001` (`CONFIRMED` — P3):** `comm_social` ID `1` has `name: "Facebook"` with `link: "https://www.linkedin.com/feed/"` (intended Facebook URL requires user confirmation).

---

## 2. Git Baseline
- **Branch & HEAD:** `master` @ `5ed921b` (all pre-existing modifications and `TESTING_DOCUMENTATION/` reports preserved untouched).

---

## 3. Technical Analysis & Remediation Plan

### P0 — Production Blockers (Must Resolve Before Production Cutover)
1. **Trust Proxy (`PROD-BLK-001` — Confirmed Required Fix):**
   - **Recommended Config:** Set `app.set("trust proxy", 1)` (only when deployed behind **one** trusted reverse proxy such as Nginx, or configure exact proxy hop count/subnet) so `X-Forwarded-Proto: https` sets `req.secure = true` for `secure` session cookies and `express-rate-limit` reads the real client IP without trusting arbitrary client `X-Forwarded-For` spoofing.
2. **Verified Backup & Isolated Restore Test (`PROD-BLK-002` — Confirmed Required Fix):**
   - **Plan:** Execute `mongodump --db=nutancollege_cms_test` to a verified disk path, verify `.bson`/`.metadata.json` checksums, and test `mongorestore --db=nutancollege_cms_phase8_test` into an isolated database before production cutover. Define RPO (24h daily dump) and RTO (<30m).
3. **Production Infrastructure (`PROD-BLK-003` — Confirmed Required Fix):**
   - **Architecture:** Nginx (HTTPS/TLS + `try_files $uri /index.html;` for `client/dist` + `/api` & `/uploads` proxy to Node `:5000`) + PM2/systemd + dedicated production MongoDB (TLS + least-privilege user, never `nutancollege_cms_test`) + persistent volume for `server/uploads/`.

### P1 — High Priority (Reliability & UAT)
4. **Graceful Shutdown (`PROD-MED-001` — Confirmed Required Fix):**
   - Handle `SIGTERM` and `SIGINT` in `server/src/server.js`: call `server.close(...)` to stop new connections while draining in-flight requests, close `mongoose.connection.close()`, and exit cleanly. On `unhandledRejection` / `uncaughtException`, log and exit cleanly (relying on PM2/systemd restart rather than continuing in an undefined state).
5. **Remaining UAT:** Complete live browser UAT for `Administrator` (Role 2), `Publisher` (Role 3), `Editor` (Role 4), Feedback submission, and broader CMS write/upload workflows in `nutancollege_cms_phase8_test`.

### P2 — Medium Priority (Maintenance & Dependencies)
6. **CKEditor 4.22.1 Migration (`QA-CK-EOL` — Conditional / User Decision):**
   - Plan migration from EOL `ckeditor4@4.22.1` to CKEditor 5 (or licensed CKEditor 4 LTS) while preserving stored bilingual HTML in `tbl_pages`, `comm_explore_departments`, `comm_events`, `comm_news`, and `comm_settings`.
7. **npm Audit Dev Dependencies (`cross-spawn` critical, `minimatch` low):**
   - Both are transitive dev/build-tooling dependencies (not in `client/dist` browser bundle). Update build/lint tooling during a scheduled maintenance window.

### P3 — Low Priority (Data Quality)
8. **Social Link Mismatch (`DEF-P5-001` — User Confirmation Required):** Confirm the intended official Facebook URL for `comm_social` ID `1` and update via Admin CMS → Social Links.

---

## 4. Final Production Readiness Assessment
**`NOT READY FOR PRODUCTION`** until P0 blockers (`PROD-BLK-001`, `PROD-BLK-002`, `PROD-BLK-003`) are resolved and verified. Stopping after Phase 10 as instructed.
