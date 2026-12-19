# NutanCollegeCMS — Admin CMS Logo Upload Bug Fix Report

**Status:** **`IMPLEMENTED AND TESTED (Unit & Build)`**

## 1. Actual Root Cause
- In `server/src/modules/settings/settings.controller.js` (lines 210–211), the controller passed `logo: req.files?.logo?.[0]` and `favicon: req.files?.favicon?.[0]` to `settings.service.js`, **omitting `admin_logo: req.files?.admin_logo?.[0]`**.
- As a result, Multer received and saved `admin_logo` to `uploads/logo/`, but `settings.service.js` never received `uploads.admin_logo`, so `comm_settings.admin_logo` was never updated in MongoDB.

## 2. Files Modified
1. `server/src/modules/settings/settings.controller.js`: Added `admin_logo: req.files?.admin_logo?.[0]` to the `uploads` object passed to `settings.service.js`.
2. `client/src/components/common/Sidebar.jsx`: Added cache-busting `?v=${Date.now()}` and `admin-logo-updated` event listener so the sidebar refreshes immediately after saving.

## 3. Regression & Build Results
- **Backend Unit Suite (`npm test`):** **183 / 183 PASSED**.
- **Client Production Build (`npm run build`):** **PASS**.
- **Public Header (`logo`) & Footer (`favicon`):** Preserved independently.
