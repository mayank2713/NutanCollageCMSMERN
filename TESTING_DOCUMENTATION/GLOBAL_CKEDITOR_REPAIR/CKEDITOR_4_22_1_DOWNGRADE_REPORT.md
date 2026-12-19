# NutanCollegeCMS — CKEditor 4.22.1 Downgrade Report

**Status:** **`IMPLEMENTED BUT NOT BROWSER VERIFIED`** (Chrome DevTools connection lost during verification)

## 1. Package & Asset Changes
- `client/package.json` & `client/package-lock.json`: Pinned `ckeditor4` to exact `4.22.1` (`npm install ckeditor4@4.22.1 --save-exact`).
- `client/src/components/common/RichTextEditor.jsx`: Removed LTS-only `versionCheck: false`, preserved `window.CKEDITOR_BASEPATH = "/vendor/ckeditor4/"`.
- `npm run build`: **PASS** (11.80s), copying `4.22.1` Standard assets into `public/vendor/ckeditor4/` and `dist/vendor/ckeditor4/`.

## 2. Licensing & Security Maintenance Note
- CKEditor `4.22.1` is open-source (GPL/LGPL/MPL) and does **not** require a commercial LTS license key.
- **Security Limitation:** CKEditor 4.22.1 is EOL and no longer receives upstream security patches; plan a migration to a supported editor (e.g., CKEditor 5 or TipTap) before long-term production deployment.
