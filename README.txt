NUTAN COLLEGE CMS - MENU MODULES STAGE 1 PATCH

Apply this patch to the existing project at C:\NUTANCOLLAGECMS-MERN.
It adds the dedicated Front Menu > Menu Modules admin feature. It does not replace
or modify the existing Admin Menu implementation.

Files are arranged by their project-relative paths. Copy/merge them into the
matching folders, allowing the included app.js and AppRoutes.jsx to replace the
existing versions (they contain the new route registration plus existing code).

Backend API:
GET    /api/menu-modules
GET    /api/menu-modules/:id
POST   /api/menu-modules
PUT    /api/menu-modules/:id
DELETE /api/menu-modules/:id

Collections:
tbl_menu_modules
 tbl_menu_modules_log

The delete dependency check correctly targets the original public Front Menu
collection tbl_menu, not the Admin Menu collection tbl_menus.

Access is protected using the same authenticated, active-privilege and
Super-Admin-only pattern used by the existing Admin Menu and Access List routes.

After copying:
1. Stop and restart the backend: cd server; npm run dev
2. Start/restart frontend: cd client; npm run dev
3. Login as Super Admin and open Front Menu > Menu Modules.
4. Test add, list, edit and delete. A module referenced in tbl_menu must not delete.
5. Verify update/delete audit entries in tbl_menu_modules_log.

IMPORTANT:
- This patch implements Stage 1 (Menu Modules admin CRUD + audit logging).
- It does not yet implement Front Menu Top/Footer/Side management or public-site
  navigation rendering; those are subsequent stages.
- It does not automatically import the original MySQL tbl_menu_modules data.
  Data migration must be performed separately after confirming the target
  MongoDB collection state and preserving existing IDs.
- Server JavaScript syntax checks passed in the preparation environment.
  Frontend production build could not be verified in this environment because
  the uploaded node_modules package lacks the platform-specific Rolldown native
  binding. Run npm install on the Windows project before building if needed.
