# NutanCollegeCMS — CKEditor 4 Global Root Cause Report

- **Root Causes:**
  1. `client/src/components/common/RichTextEditor.jsx` did not set `window.CKEDITOR_BASEPATH = "/vendor/ckeditor4/"` before loading `/vendor/ckeditor4/ckeditor.js`.
  2. `ckeditor.replace(...)` did not set `versionCheck: false` for CKEditor 4.25.2-lts.
  3. `client/src/features/manageModules/ManageModuleForm.jsx` omitted `moduleKey === "explore-departments"` from `richText`, causing Department Description (Hindi) and Description (English) to render as plain `<textarea>` elements.
