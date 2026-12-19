# Super Admin Authorization Audit

## Executive result

The MERN Admin Master CRUD endpoints have explicit Super Admin checks, but they check the **currently active role**, not an immutable primary role. The active role can come from `tbl_admin_privilege`. The current test database contains a date-valid role-1 assignment for an administrator whose primary role is 4. The assignment is non-default, but the mounted privilege-assignment switch route allows its owner to activate any eligible assignment owned by that account. The mounted User & Role Mapping default endpoint can also make an eligible assignment the default.

There is also a source-backed privilege escalation risk in User & Role Mapping: role 2 can create mappings, the service offers every active role, and creation does not restrict which role can be assigned. A role-1 mapping can therefore be used as an active role by its owner, while Admin Master endpoints trust active role ID 1. No changes were made.

## Original CodeIgniter behavior

- `SUPER_ADMIN` is role ID 1; `ADMIN` is role ID 2 (`application/config/constants.php`).
- `check_auth_pro` bypasses ACL/function checks when the privilege ID is 1. For other IDs, it checks the Access List and `user_acl`.
- The shared `Admin_Controller` constructor has its `_checkAuthorization(...)` invocation commented out. No active controller call site was found. Consequently the SQL procedure's intended role/function policy is not demonstrated as effective for ordinary routes.
- The sidebar's `customMenu()` filters menu IDs using the current role's `upm_range`; hiding links is presentation, not controller authorization.
- The original User & Role Mapping dropdown limits Super Admin to role IDs 2 and 3, and Administrator to role ID 3. This is narrower than the current MERN service.

## MERN protections confirmed

These API routers apply authentication, active-role resolution and `superAdminOnlyMiddleware`:

- `/api/roles`
- `/api/menus`
- `/api/menu-modules`
- `/api/access-list`
- `/api/acl`

`superAdminOnlyMiddleware` permits only `Number(req.activePrivilege.role_id) === 1`. An account whose primary role is 1 but whose active assignment has another role is not treated as Super Admin by these routes.

User creation has a separate backend gate: role 1, or role 2 with menu ID 4 in its active menu IDs. User & Role Mapping instead accepts manager roles `[1, 2]`.

## High-priority finding: role-1 assignments are not constrained

Evidence:

1. `getMappingOptions` returns all active roles to either manager role.
2. `createMapping` verifies that the selected role exists and is active, but does not apply the original role-1/role-2 assignment scopes.
3. Mapping creation sets the assignment active (`status: 1`) and date-bounded. `resolveAssignment` checks ownership, active/deleted state and date eligibility, but not whether the assigning manager was allowed to grant that role.
4. The mounted `POST /api/privilege-assignments/switch/:id` allows an administrator to switch to any eligible assignment owned by that administrator. It checks assignment ownership, active/deleted state and date eligibility, but cannot distinguish whether the manager who created it was allowed to grant that role.
5. The mounted `/api/user-role-mapping/:id/default` endpoint accepts a mapping ID after checking the manager role, updates default flags for the target administrator, and updates the target's `admin_upm_id`. It does not enforce the original actor-to-target role scope.
6. `activePrivilegeMiddleware` resolves the selected session assignment or eligible default; Admin Master routes trust the resulting active role ID. A role-1 assignment therefore satisfies the Super Admin middleware.
7. The test database contains assignment ID 19 for administrator ID 90, role ID 1, active and undeleted, with a window covering 2026-12-18. The associated account's primary role is 4. Its `added_by` is administrator ID 1. The database row alone does not establish intent or prove it is currently the effective role.

**Impact:** A manager able to create or set a role mapping can grant a target user Super Admin context unless a separate policy outside these inspected routes prevents it. This exceeds the original role-selection limits. Treat as a high-priority authorization gap; do not use the reported row as proof of production state.

## Additional authorization observations

- The frontend `ProtectedRoute` checks authentication and mandatory password state only. It does not check whether `menu_id` is in the active privilege's menu list before rendering a nested route.
- Sidebar visibility is based on `menu_ids`. It does not replace server authorization.
- API checks differ by module. The Admin Master role/access/ACL/menu APIs are guarded, but `userRoleMapping` and user endpoints have different service rules.
- `getUserById` validates that an active role ID is present but does not scope the target administrator to the caller's role. `updateUser` checks selected role limits, but does not apply a comparable target-user visibility check in the reviewed service path.
- The legacy role ID contract is inconsistent with live role names: ID 4 is Editor in the supplied SQL and test DB, while client/server logic treats it as Department.

## Recommended implementation order (approval required)

1. Confirm the authoritative role-ID/name mapping and whether role ID 1 may ever be assigned as an additional/default role.
2. Enforce actor-to-target role scope server-side in mapping options, create, status/default operations and any role-changing endpoints; do not rely on filtered dropdowns.
3. Review the existing role-1 assignment in the appropriate authorized environment and confirm its intent before any data action. No record was changed in this audit.
4. Define whether role-range menu access is only navigation or a true authorization policy, then enforce the approved policy on backend routes.
5. Re-run role-1/2/other-role tests with an authorized CMS session and verify database state before marking accepted.

## Status

| Area | Status |
|---|---|
| Source-level Super Admin checks | Verified |
| Test DB role/account/mapping snapshot | Read-only verified |
| Production user intent/state | Not verified |
| Browser/session reproduction | Not verified; no authorized CMS session available |
| Fixes or permission changes | None; audit-only request |
