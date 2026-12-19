# NutanCollegeCMS — Phase 2: Migration Gap Report (CodeIgniter vs MERN)

- **Core Admin Master, Auth, User Management, User & Role Mapping, Pages, Front Menu, Website Settings, Manage Modules, Activity, Master Management, Front User:** All core workflows are implemented in MERN and verified via 183/183 backend unit/integration tests and live SuperAdmin browser checks.
- **Routing Difference:** Original CodeIgniter used controller-named URLs (`/admin/noticeboard`, `/admin/activity`, `/admin/frontuser`), whereas MERN routes list views dynamically via `/admin/menu/:menuId`.
- **Unverified in Browser:** Persistent write/upload/delete operations (prohibited in read-only mode) and non-SuperAdmin browser sessions (`Administrator`, `Publisher`, `Editor`).
