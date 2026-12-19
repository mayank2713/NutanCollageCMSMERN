# NutanCollegeCMS — ISS-001 Remediation Report

**Status:** **FIXED AND VERIFIED**  
**Issue ID:** `ISS-001` (Medium)  
**Scope:** Controlled remediation for `ISS-001` only

---

## 1. Original Defect & Root Cause
- **Defect:** Requests to nonexistent files under `/uploads/*` returned a `404` HTML Express error page containing `<pre>Error: ENOENT:...` and internal filesystem path details.
- **Root Cause:** `server/src/app.js` used `express.static(..., { fallthrough: false })` without a global 4-argument Express error-handling middleware `(err, req, res, next)`.

---

## 2. Files Modified & Exact Changes
- **Modified File:** `server/src/app.js` (only file modified)
- **Change:** Added a global 4-argument Express error-handling middleware before `export default app;`:
  - Maps `404` / `ENOENT` errors to HTTP `404` JSON `{ "success": false, "message": "Resource not found." }`.
  - Preserves client error messages for `status < 500`.
  - Logs `500+` errors server-side and returns `{ "success": false, "message": "Internal server error." }` without exposing stack traces or filesystem paths.

---

## 3. Verification Results
- **Syntax Check (`node --check src/app.js`):** **PASS**
- **Full Backend Test Suite (`npm test`):** **183 / 183 PASSED** (0 failed, 0 skipped, 8.3s)
- **Live HTTP Verification (`app.listen(0)`):**
  - `GET /uploads/nonexistent-audit-file-12345.png` -> `404`, `Content-Type: application/json; charset=utf-8`, Body: `{"success":false,"message":"Resource not found."}` (zero `ENOENT`, paths, or stack traces).
  - `GET /api/health` -> `200`, `{"success":true,"message":"Nutan College CMS API is running"}`.
- **Git Diff Check (`git diff --check`):** **PASS** (exit code 0).
- **Change Control:** Only `server/src/app.js` was modified; no database records, dependencies, or unrelated files were changed.
