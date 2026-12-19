# NutanCollegeCMS — Master QA Audit: Phase 1 Rerun (Live Browser Smoke Testing)

**Role:** Senior QA Engineer & Independent Software Test Lead  
**Mode:** Strictly Read-Only (Zero code, config, or database modifications)  
**Supersedes:** `Stage1.md` (preserved as historical evidence)

---

## 1. Executive Summary
- **Overall Phase 1 Rerun Status:** **PASS** (All live Chrome smoke tests passed).
- **Environment:** Backend `http://localhost:5000` (`200 OK`), MongoDB `nutancollege_cms_test` (`89` collections), Frontend `http://localhost:5175` (`npm run build` passes), Chrome DevTools connected with active SuperAdmin session.

---

## 2. Live Browser Smoke-Test Results

### A. CKEditor 4.22.1 (Standard) — **PASS**
- **`/admin/pages/new`:** `window.CKEDITOR.version` = `"4.22.1 (Standard)"`, `2` instances, `2` visible `.cke_top` toolbars, `2` `iframe.cke_wysiwyg_frame` iframes.
- **`/admin/pages/52/edit`:** `2` instances, `2` toolbars, `2` iframes with rendered HTML (`"Awaiting"`).
- **`/admin/manage-modules/explore-departments/1/edit`:** `2` instances, `2` toolbars, `2` iframes with formatted Hindi & English HTML.

### B. Admin Menu (`/admin/menu/7`) — **PASS**
- Modern tree rendered with **no** visible `ID` or `Order` columns.

### C. Public Website & Bilingual Switching — **PASS**
- **Footer `Feedback` Link → `/feedback`:** Visible in footer bottom bar; clicking opens `/feedback` with centered card (`width: 647px` in `1280px` viewport).
- **`/module/academic`:** English `<h1>` = `"Academics"` | Hindi `<h1>` = `"शैक्षणिक"`.
- **`/module/explore-departments`:** English `<h1>` = `"Department"` | Hindi `<h1>` = `"विभाग"`.

---

## 3. Console & Network Diagnostics
- Zero application-level JS or `/api/*` errors.
- External `ux4g.gov.in/docsapi/track` CORS `net::ERR_FAILED` (`DEF-P2-002`, third-party).
- CKEditor `4.22.1` logs an EOL version notice (`not secure. Consider upgrading to 4.25.2-lts`).

---

## 4. Blocked & Untested Workflows
- **Non-SuperAdmin Browser Sessions (`Administrator`, `Publisher`, `Editor`):** `BLOCKED` (no authorized sessions provided).
- **Persistent Write Operations:** `BLOCKED — WRITE AUTHORIZATION REQUIRED`.
