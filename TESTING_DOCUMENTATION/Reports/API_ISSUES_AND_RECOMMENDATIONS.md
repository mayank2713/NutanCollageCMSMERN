# NutanCollegeCMS — API Issues & Recommendations

---

## ISS-001 — Missing Global Express Error-Handling Middleware

- **Severity:** MEDIUM
- **Module:** Core Express App
- **Endpoint:** All endpoints (`/api/*`, `/uploads/*`)
- **Exact Problem:** `server/src/app.js` does not define a 4-argument Express error-handling middleware `(err, req, res, next)`. Additionally, `/uploads` uses `express.static(..., { fallthrough: false })`, which passes a 404 error to `next(err)` when a file is missing.
- **Reproduction Steps:** Request a nonexistent file under `/uploads/nonexistent.png` or trigger an unhandled error in any route.
- **Expected Behavior:** Consistent JSON error response without internal stack traces.
- **Actual Behavior:** Falls through to Express 5 default error handler.
- **Root Cause:** No global error middleware registered at the end of `server/src/app.js`.
- **Relevant Backend File:** `server/src/app.js`
- **Recommended Correction:** Add a global `(err, req, res, next)` JSON error handler at the bottom of `server/src/app.js` that hides stack traces in production and returns a consistent `{ success: false, message }` payload.
- **Regression Tests Required:** Test 404 on `/uploads/missing.png` and unhandled error responses.

---

## ISS-002 — Commented-Out Duplicate Code in `app.js` and `AppRoutes.jsx`

- **Severity:** LOW
- **Module:** Core App / Frontend Routing
- **Endpoint:** N/A
- **Exact Problem:** `server/src/app.js` (lines 150–252) and `client/src/routes/AppRoutes.jsx` (lines 887–932) contain large blocks of commented-out legacy/duplicate code.
- **Relevant Backend File:** `server/src/app.js`
- **Relevant Frontend File:** `client/src/routes/AppRoutes.jsx`
- **Recommended Correction:** Remove dead commented-out blocks during the next cleanup pass.

---

## ISS-003 — Live End-to-End HTTP & Database Verification Pending Outside Sandbox

- **Severity:** INFORMATIONAL
- **Module:** All Modules
- **Endpoint:** `http://localhost:5000/api/*`
- **Exact Problem:** Live HTTP probing against `http://localhost:5000` was blocked in the sandboxed environment (`ERR: fetch failed`).
- **Recommended Correction:** Run the non-destructive live HTTP smoke test against `http://localhost:5000` in an environment where MongoDB (`nutancollege_cms_test`) and Node.js can bind and communicate.
