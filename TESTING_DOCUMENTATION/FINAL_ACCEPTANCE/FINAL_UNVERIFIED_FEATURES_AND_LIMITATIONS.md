# NutanCollegeCMS — Final Unverified Features & Limitations

1. **Non-SuperAdmin Browser Sessions (`BLOCKED`):** `Administrator` (Role 2), `Publisher` (Role 3), and `Editor` (Role 4) were not tested in a live browser due to unavailable sessions/credentials.
2. **Broader CMS Write Operations (`NOT VERIFIED`):** Only **Manage Page** (`tbl_pages` ID `53`) was tested with live Create/Read/Update/Delete; remaining modules' write endpoints are covered by automated unit tests only.
3. **Live File Upload Mutations (`BLOCKED`):** Uploading real files to `/uploads/*` was skipped to avoid mutating the shared uploads directory.
4. **Public Feedback Submission (`NOT VERIFIED`):** `POST /api/front-menu/public/feedback` was not submitted per read-only rules.
5. **Load, Penetration & Backup-Restore Testing:** Not performed.
