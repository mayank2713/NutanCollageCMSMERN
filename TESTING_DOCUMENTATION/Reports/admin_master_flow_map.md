# Admin Master and Role Authorization Flow Map

## 1. Role/menu resolution and request lifecycle

### Original CodeIgniter

1. Login writes an `AUTH_USER` session containing the selected role (`USER_UPMID`) and mapping row.
2. `Admin_Controller` validates login/session/token and account status.
3. `getPrivilege()` reads `tbl_user_previlege_master.upm_range`.
4. `customMenu()` selects only `tbl_menus.id` values in that range and the sidebar renders them.
5. The shared constructor does **not** call `_checkAuthorization`; the call to the Access List/ACL stored procedure is commented out.

The role range therefore controls the rendered sidebar. It is not evidence that every controller method is protected by `tbl_auth_acl`.

### MERN

1. `authMiddleware` resolves the authenticated administrator.
2. `activePrivilegeMiddleware` validates the session's `active_assignment_id`; without one it resolves a default eligible assignment, then falls back to the active administrator's primary `admin_upm_id`.
3. It resolves the role document and parses `upm_range` into `menu_ids`, adding active ancestors for hierarchy display.
4. The sidebar requests `/api/privilege-context` and displays the returned menu tree.
5. `ProtectedRoute` checks authentication and first-login password state, not whether the requested menu ID is in `menu_ids`.
6. Individual API routers apply their own middleware; this is inconsistent by module. The Admin Master management APIs apply Super Admin guards, while the mapping/user flows use different role allow-lists.

## 2. Admin Master data/authorization paths

| Operation | UI/API path | Data path | Authorization observed |
|---|---|---|---|
| Edit role and privilege tree | `/admin/menu/6` → `/api/roles` | `tbl_user_previlege_master.upm_range`; log collection | Active role ID 1 required for the API. |
| Admin Menu | `/admin/menu/7` → `/api/menus` | `tbl_menus`; dependency checks against Access List and role ranges | Active role ID 1 required. |
| Access List | `/admin/menu/8` → `/api/access-list` | `tbl_auth_controller_function` | Active role ID 1 required; list returns active records. |
| Assign User Access / ACL | `/admin/menu/9` → `/api/acl` | `tbl_auth_acl` referencing role and menu | Active role ID 1 required. |
| User & Role Mapping | `/admin/menu/25` → `/api/user-role-mapping` | `tbl_admin_privilege` with date, role, designation, scope and status | Active role ID 1 or 2 accepted. Target-role scoping is absent in the MERN service. |
| Manage User | `/admin/menu/4` and `/admin/users/:id/edit` → `/api/users` | `tbl_admin`, `tbl_admin_user_detail`, role/designation/department data | Create is explicitly gated for role 1 or role 2 with menu 4. Read/update have weaker checks described in the gap report. |

## 3. User role assignment and effective role

MERN `createMapping` stores an additional assignment in `tbl_admin_privilege` with `fk_admin_id`, `fk_upm_id`, scope, `from_date`, `to_date`, status, and `is_default: 0`. `getEligibleAssignments` accepts active, undeleted assignments whose date window includes now (or a default assignment with no dates). The mounted `POST /api/privilege-assignments/switch/:id` validates that an assignment belongs to the current user and is eligible, then stores its ID in the session; it does not re-check whether the original manager was allowed to grant that role. The mounted `PATCH /api/user-role-mapping/:id/default` path also lets a manager set a mapping as default and updates the target administrator's primary `admin_upm_id`. `activePrivilegeMiddleware` resolves the session assignment or default role, and `superAdminOnlyMiddleware` checks the resulting active role ID.

The original mapping form similarly stores additional, time-bounded assignments, but its dropdown code limits role choices by the actor's current role. The MERN service does not preserve that restriction.

## 4. Departments denial: exact source path

### Create form

`UserManagement.jsx` runs an effect when the add form is open and `form.pid === 4`; it calls `fetchDepartments()`, which issues `GET /admin-mapping/departments`. The backend route applies authentication and `activePrivilegeMiddleware`. The controller passes `req.activePrivilege.role_id` to `getDepartmentsForUserCreation`. That service only permits role ID 2; all other roles throw `DEPARTMENT_ACCESS_DENIED`. The controller maps that error to HTTP 403 and the exact message reported by the user.

### Edit form

`UserEdit.jsx` loads the user's persisted `admin_upm_id` into `form.pid`. If that value is 4, a second effect calls the same Departments endpoint without checking the current actor role. Thus a Super Admin viewing/editing a role-4 record issues a request that the endpoint rejects. The API's rejection is deterministic for every active role except 2.

### Data/name conflict

The live test database identifies role ID 4 as **Editor**, while the UI fallback and legacy constants treat ID 4 as **Department**. The mismatch means the edit page can request department data for an Editor record. It is separate from the authorization check, but contributes to the erroneous UI state.

### Verification boundary

The frontend code, route, controller, service and database were traced, and the test database has 51 active department records. No authenticated browser/network request was performed, so no HTTP capture or rendered-page reproduction is claimed.
