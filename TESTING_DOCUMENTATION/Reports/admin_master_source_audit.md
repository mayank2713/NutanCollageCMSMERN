# Admin Master and Authorization Source Audit

## Scope and method

This is a read-only comparison of the supplied CodeIgniter source and SQL dump with the MERN application. The audit covers Admin Master, role/menu privileges, Access List, ACL, administrator role mappings, Super Admin authorization, and the reported Departments denial. Only audit documents and the acceptance matrix were changed for this audit; no application code, configuration, schema, or database records were changed. Existing uncommitted worktree changes from prior work were preserved.

The MongoDB checks used read operations only against the locally configured `nutancollege_cms_test` database. No credentials, password hashes, email addresses, or phone numbers are included in these reports. This is a development/test database snapshot, not evidence of production state.

## Original CodeIgniter feature inventory

| Area | Original source | Data/dependency | Observed behavior |
|---|---|---|---|
| Admin Menu | `application/controllers/manage/Adminmenu.php`, `application/models/manage/MenuModel.php`, `application/views/admin/menu/*` | `tbl_menus`, `tbl_menus_log` | Creates/edits/reorders/deletes hierarchical menu records. Delete checks Access List and role-range dependencies; edits/deletes are logged. |
| Role Management / privilege tree | `application/controllers/manage/Userprivilege.php`, `application/models/manage/PrevilegeModel.php`, `application/views/admin/privilege/*` | `tbl_user_previlege_master`, `tbl_user_previlege_master_log`, `tbl_menus` | Stores selected menu IDs as comma-separated `upm_range`; validates role name/description; role changes are logged. Role ID 1 receives special handling for disabled menu ID 203. |
| Access List | `application/controllers/manage/Accesslist.php`, `application/models/manage/AccesslistModel.php`, `application/views/admin/accesslist/*` | `tbl_auth_controller_function`, its log table, `tbl_menus` | Associates a menu/controller with a comma-separated function list. A menu can have one Access List record. Deletion is blocked while an ACL row references the menu. |
| Assign User Access / ACL | `application/controllers/manage/Acl.php`, `application/models/manage/AclModel.php`, `application/views/admin/acl/*` | `tbl_auth_acl`, `tbl_auth_acl_log`, Access List and role tables | Associates a privilege/role and menu with allowed functions. The role+menu pair is checked for duplicates; changes/deletes are logged. |
| Manage User | `application/controllers/manage/User.php`, `application/models/manage/UserModel.php`, `application/views/admin/user/*` | `tbl_admin`, `tbl_admin_user_detail`, `m_department`, designation/role tables | Creates and edits administrator records and department details. Role IDs determine which roles and department fields appear. |
| User & Role Mapping | `application/controllers/manage/UserRoleMapping.php`, `application/models/manage/UserRoleMappingModel.php`, `application/views/admin/user_role_mapping/*` | `tbl_admin_privilege`, `tbl_admin_privilege_log`, admin, role, designation, department and hierarchy tables | Creates time-bounded additional privilege assignments with scope, reason, verification document, status and default-selection behavior. The user list and selectable roles are filtered by the current role in this controller. |
| Shared admin layout and authorization | `application/libraries/Admin_Controller.php`, `application/helpers/cms_helper.php`, `application/views/admin/element/inc_sidebar.php` | `tbl_admin`, `tbl_user_previlege_master`, `tbl_menus` | Requires an authenticated session, checks account status/onboarding and validates the login token. Sidebar visibility comes from the active role's `upm_range`. |
| Routes/constants | `application/config/routes.php`, `application/config/constants.php`, `application/config/cms_config.php` | menu/role IDs and table names | `/manage` is routed to `manage/Authuser`; module controllers otherwise use CodeIgniter's controller/method routing. Constants define role IDs 1–7. |

The provided SQL also defines `check_auth_pro` and the `user_acl` view. The procedure is intended to compare Access List functions and ACL rows, with role ID 1 bypassing the function-level check. However, the call to `_checkAuthorization` in the shared `Admin_Controller` constructor is commented out, and no active call site was found in the application controllers. Therefore, the procedure's presence does not establish that normal CMS requests enforce that policy.

## MERN implementation inventory

| Area | MERN source | Current enforcement/data path |
|---|---|---|
| Active role context | `server/src/middlewares/activePrivilege.middleware.js`, `server/src/modules/userRoleMapping/*`, `server/src/modules/privilegeAssignment/*` | Resolves the session-selected assignment, otherwise a default eligible assignment, then falls back to `tbl_admin.admin_upm_id`. `server/src/app.js` mounts `/api/privilege-assignments`; its switch endpoint activates an eligible assignment owned by the current user. The mounted User & Role Mapping default endpoint can also set a target account's default role. The resolved role's `upm_range` supplies menu IDs. |
| Role Management | `server/src/modules/role/*`, `client/src/features/role/*` | `/api/roles` requires authentication, active privilege resolution and `superAdminOnlyMiddleware`; role create/edit persists `upm_range` and audit history. |
| Admin Menu and Menu Modules | `server/src/modules/menu/*`, `server/src/modules/menuModule/*` | Their APIs require role ID 1 in the active context. Menu deletion checks Access List and role-range references. |
| Access List and ACL | `server/src/modules/accessList/*`, `server/src/modules/acl/*`, `client/src/features/accessList/*`, `client/src/features/acl/*` | CRUD APIs require role ID 1. Access List deletion checks `tbl_auth_acl`; ACL rows reference roles and active Access List modules. |
| Manage User | `server/src/modules/user/*`, `client/src/features/user/*` | Creation has a server-side gate for role 1 or role 2 with menu ID 4, and creation/update role checks. Department lookup is a separate API. |
| User & Role Mapping | `server/src/modules/userRoleMapping/*`, `client/src/features/userRoleMapping/*` | Mapping APIs require an active role of 1 or 2. They use the legacy collections but the service does not constrain the target role to the original role-specific options. |
| Frontend route protection | `client/src/routes/ProtectedRoute.jsx`, `client/src/routes/AppRoutes.jsx`, `client/src/components/common/Sidebar.jsx` | `ProtectedRoute` checks authentication and mandatory password change; the sidebar filters menus from `/api/privilege-context`. The route guard itself does not verify that a menu ID is in the active role's `menu_ids`. |

## Source-backed findings

1. **Menu visibility and endpoint authorization are distinct.** Both applications build menus from role-range IDs. In CodeIgniter the global per-function ACL call is disabled. MERN's sidebar is role-filtered, but the client route guard is authentication-only; API enforcement varies by module.
2. **The new MERN Admin Master APIs have explicit guards.** Role Management, Admin Menu, Menu Modules, Access List and ACL routes require active role ID 1. User mapping and administrator mapping use role-specific service checks.
3. **MERN ACL records are managed but not used by shared request authorization.** Server references to `tbl_auth_acl` are in ACL CRUD and Access List/menu dependency logic; the active privilege middleware resolves `upm_range`, not `auth_function`.
4. **Role identifiers have conflicting meanings across the legacy source and supplied data.** `constants.php` calls IDs 3 and 4 CMS User and Department, but the supplied `tbl_user_previlege_master` seed and current test database name IDs 3 and 4 Publisher and Editor. The MERN UI/service also hard-code ID 4 as Department. This conflict must be resolved from an approved role specification, not guessed from an ID.
5. **Current role-mapping service scope is wider than the original.** The original `UserRoleMapping::__fillDropDown` limits Super Admin to IDs 2/3 and Administrator to ID 3. MERN returns all active roles to both role 1 and role 2, and `createMapping` validates that a target role exists but does not apply those original per-actor role restrictions.
6. **The literal Departments denial is deliberately generated by a role check.** `getDepartmentsForUserCreation` accepts only active role ID 2. The controller translates any other active role into HTTP 403 with “You are not authorized to access departments.” The department collection itself exists and has active records in the test database.
7. **A role-1 assignment exists in the test database for an account whose primary role is 4.** The assignment is status 1, not deleted, non-default, has a date window covering the audit date, and was added by administrator ID 1. Its owner can activate an eligible assignment through the mounted switch endpoint, but the database row alone does not establish that it is currently active or why it exists. The mounted default-mapping endpoint is another path that can change the default role.

## Audit status

| Check | Status |
|---|---|
| Original controllers, models, routes, shared layout and relevant SQL structures inspected | Complete |
| MERN route, service, middleware, model and relevant UI paths inspected | Complete |
| Test database inspected using read-only queries | Complete |
| Authorized CMS/browser/network reproduction | Not verified; no authenticated browser session was available |
| Code, UI, configuration, schema or data changes | None |
