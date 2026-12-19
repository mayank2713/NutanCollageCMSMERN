# ACL, Access List and Privilege Tree Audit

## Intended model in the original source

The original source keeps two distinct authorization structures:

1. `tbl_user_previlege_master.upm_range` is a comma-separated list of menu IDs used to build the CMS sidebar.
2. `tbl_auth_controller_function` defines which controller functions belong to a menu.
3. `tbl_auth_acl` maps a role (`priviledge_id`) and menu (`menu_id`) to permitted function names (`auth_function`).
4. `user_acl` joins ACL records to role and menu metadata.
5. `check_auth_pro` checks Access List membership and then checks `user_acl`; role ID 1 is bypassed.

The role form stores menu IDs, not function names. The ACL form stores role/menu/function associations. Admin Menu deletion checks Access List and role-range dependencies; Access List deletion checks ACL dependencies.

## Runtime activation caveat in CodeIgniter

Although `check_auth_pro` and `user_acl` exist, the shared `Admin_Controller` constructor comments out the call to `_checkAuthorization`. A search found no other active application call to `_checkAuthorization`. Therefore, the original source contains a function-level policy definition but the inspected standard CMS request path does not invoke it. `getPrivilege()`/`customMenu()` still filter which menu items appear.

## MERN implementation

- `Role` persists `upm_range`; `activePrivilegeMiddleware` parses it and returns menu IDs for sidebar rendering.
- The role privilege tree loads `tbl_menus`, excludes menu ID 203 from the editable tree, and retains ID 203 for role ID 1 on save.
- `AccessList` and `ACL` models map to the original collection names and fields. Admin APIs are role-1-only.
- ACL CRUD validates active roles/modules and role-menu uniqueness; Access List deletion checks `tbl_auth_acl`; menu deletion checks Access List and role-range dependencies.
- No shared server authorization middleware reads ACL `auth_function` or evaluates the current controller/function against `tbl_auth_acl`. Searches show ACL fields are used in ACL CRUD and dependency checks, while `activePrivilegeMiddleware` resolves menu IDs only from `upm_range`.
- `ProtectedRoute` only checks authentication and forced password change. The dynamic sidebar uses active-role menus, but direct frontend routes are not guarded by membership in `menu_ids`.

## Data observed in `nutancollege_cms_test`

- Role 1 range: 72 menu IDs; includes Admin Master menu IDs 2, 6, 7, 8 and 9.
- Role 2 range: 45 menu IDs; includes the Admin Master parent but not IDs 6–9. It includes Manage User and User & Role Mapping IDs 4 and 25.
- `tbl_auth_acl`: two active rows in total, one for each of role IDs 1 and 2.
- `tbl_auth_controller_function`: 41 rows, 40 active.

These are read-only observations from a test database, not production-state claims.

## Findings

| Finding | Status | Impact |
|---|---|---|
| Role-range tree and Access List/ACL data are modeled separately | Partial parity | Data relationships are present and visible, but do not establish active enforcement. |
| MERN ACL function list is not connected to shared API authorization | Gap | A role's `auth_function` rows do not currently provide per-function authorization through the inspected shared middleware. Other route-specific checks may still apply. |
| Client route protection does not check role menu IDs | Gap | Hiding a link in the sidebar does not prevent an authenticated user from navigating directly to that route; backend behavior depends on the specific API router. |
| CodeIgniter procedure's invocation is disabled in shared admin base | Legacy caveat | Do not treat the original procedure definition as proof of active legacy ACL enforcement. |
| Parent IDs and ID 203 special case | Preserved behavior | Parent menus are included for hierarchy display; role 1 keeps the hidden/disabled ID 203 in its range. |

## Recommendation

Do not silently enable or remove ACL behavior during an audit. First approve a policy source of truth: menu-level `upm_range`, function-level ACL, or an explicitly defined combination. Then enforce it server-side and add tests for direct UI routes and API calls. Keep role ID 1's bypass explicit and separately test active-assignment switching.
