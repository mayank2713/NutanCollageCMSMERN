# NutanCollegeCMS — Read-Only CMS-to-Public Website Propagation Audit Report

**Overall Classification:** **`INTEGRATION VERIFIED WITH LIMITATIONS`**  
**Database:** `nutancollege_cms_test` (Strictly Read-Only)

## Summary
- **Fully Verified Live (DB → Public API → React → Browser):** Website Settings (`comm_settings` id `1`), Social Links (`comm_social`, 4 links), Front Menu (`tbl_menus`, 14 top menu items), Manage Page (`tbl_pages`, `page_id: 1` default + 21 active pages, HI/EN bilingual), Public Search (`/search`), Manage Modules (Notice Board, Events, Photo Gallery, Message Board `/message-board/details/8`, Explore Departments), and Media (`31/31` images loaded, `0` broken).
- **Not Verified (Write-Prohibited):** Live mutation propagation (changing settings/menus/feedback submission) is `NOT VERIFIED — WRITE TEST PROHIBITED`.
