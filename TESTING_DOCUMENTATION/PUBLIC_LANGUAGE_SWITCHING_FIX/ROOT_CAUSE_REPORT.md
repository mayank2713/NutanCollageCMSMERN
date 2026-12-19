# NutanCollegeCMS — Public Language Switching Root Cause Report

- **Root Cause (`client/src/features/public-website/pages/PublicModulePage.jsx` line 356):**
  - `pageTitle` used `getLocalizedValue(module, "title", language) || module?.module_name`.
  - Because `module` objects from `/api/front-menu/public/module/:slug` store Hindi in `module.title_hi` and English in `module.module_name` (not `module.title_en`), `getLocalizedValue(module, "title", "en")` found `title_en` undefined and fell back to `module.title_hi` (`"शैक्षणिक"`, `"विभाग"`) even when English was selected.
- **Fix:** Updated `pageTitle` in `PublicModulePage.jsx` to prefer `module?.title_en || module?.module_name || module?.title_hi` when `language === "en"`, and `module?.title_hi || module?.module_name || module?.title_en` when `language === "hi"`.
