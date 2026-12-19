# NutanCollegeCMS — Admin CMS Logo Upload Field Final Report

**Status:** **`COMPLETE — VERIFIED (Build & Code)`**

## Modified File
- `client/src/features/settings/WebsiteSettingsEdit.jsx`:
  - Added `adminLogo` state and `adminLogoPreview` (`useImagePreview()`).
  - Appended `admin_logo` to `FormData` on submit without altering `logo` or `favicon`.
  - Added **Admin CMS Logo** `<input id="website-admin-logo" type="file" />` and `.website-settings-image-preview` (`object-fit: contain`, fallback `/logo.png`).
- **Build:** `npm run build` **PASS**.
