# Admin Master MERN Gap Report

## Summary

The MERN implementation preserves the principal collection names and data relationships for roles, menus, Access List, ACL and administrator mappings. It improves explicit server-side protection on several Admin Master APIs. However, the inspected behavior has material parity and authorization gaps: current role IDs conflict with the role labels in code, function-level ACL records are not connected to shared request authorization, role-mapping assignment scopes are wider than the original, and the Departments lookup produces a deterministic 403 for active roles other than ID 2.

## Findings and priority

| Priority | Finding | Evidence and impact | Recommended next step |
|---|---|---|---|
| High | Role-1 assignment is not restricted in User & Role Mapping | Manager roles 1/2 receive all active roles in options; mapping creation checks role existence but not allowed actor-to-target role scope. The mounted default-mapping operation has no target-role scope, and active privilege resolution/Super Admin guards trust the resulting role. Test DB contains an active, date-valid role-1 assignment for account ID 90, primary role 4. This is a privilege escalation condition if granted to an unauthorized target. | Confirm policy; enforce role scope in all mapping mutations and default/role-changing paths. Review the existing row using authorized procedures. |
| High | `auth_function` ACL is not effective in shared MERN authorization | ACL data is read/written by ACL services and used for dependencies; active privilege middleware reads `upm_range` only. | Decide approved authorization semantics; enforce server-side and test direct API calls. |
| High | User details and updates have incomplete target-role scope | `getUserById` checks only that the active role ID is valid, then fetches the requested account. `updateUser` limits the role being assigned but the reviewed service path lacks a corresponding target-user scope check. | Define visibility/edit scope and enforce it in backend get/update services. |
| High | Department form uses role ID 4 despite conflicting actual role names | MERN client shows Department for `pid===4`; current SQL/Mongo role records name ID 4 Editor. This causes an unnecessary department request for role-4 users and can produce the reported 403 for actors whose active role is not 2. | Resolve the canonical role map before changing form or endpoint behavior. |
| Medium | Legacy role IDs 5–7 are referenced but absent from the returned test role data | Constants and service allow IDs 5/6 (and constants include 7); the targeted test DB query for IDs 1–6 returned active role records only for IDs 1–4. ID 7 was not included in that query. Role lookup/designation validation can reject IDs without active role records. | Confirm whether these roles are intended for this college CMS; do not seed or remap without approval. |
| Medium | Admin Master route UI is protected by authentication, not role-menu membership | `ProtectedRoute` does not inspect active `menu_ids`; sidebar filtering is present but can be bypassed by direct navigation. API protection varies by module. | Add a consistent server-side permission policy after deciding how `upm_range` and ACL interact. |
| Medium | User & Role Mapping actions accept manager IDs 1 and 2 without target ownership scope | List/options include broad active users and roles; status/default operations validate assignment ID and manager role but not whether the manager is permitted to manage that target role. | Apply target-user and target-role scopes on list, create, status and default operations. |
| Low | ACL table pair uniqueness is service-level rather than a compound database constraint | Service checks duplicate role+menu pairs, but model only declares uniqueness for `auth_id`. Concurrent requests could race unless deployment/index configuration adds the missing constraint. | Review indexes and preserve legacy duplicate semantics before adding a constraint. |
| Informational | Primary role and active assignment are separate sources | The middleware correctly uses an eligible session assignment first and primary role only when no eligible default exists; a primary-role lookup alone does not describe the active permission context. | Include both primary and active role in future acceptance evidence. |

## Department denial root cause

The endpoint maps `DEPARTMENT_ACCESS_DENIED` to HTTP 403. Its service permits only active role ID 2. `UserEdit` loads a user's primary `admin_upm_id` into `form.pid`, then requests departments whenever that value is 4. Thus a user editing an ID-4 account under Super Admin or another non-ID-2 context will get the reported error. The current test database identifies role ID 4 as Editor, so this lookup is also semantically mis-mapped. There are active department records in the test database; the denial is authorization logic, not missing collection data.

## Confirmed parity

- Legacy Mongo collections preserve names for administrator, role, menu, ACL, Access List, department details and privilege assignments.
- `upm_range` remains the menu-range representation.
- Role/menu/ACL and Access List log models are present.
- Current Role Management, Admin Menu, Access List and ACL APIs require active Super Admin role ID 1.
- User creation has backend role checks; role 1 can create roles 2/3, and role 2 can create 3/4/5/6, with a menu-ID check on role 2.
- Department records are read with active status/deletion filters.

## Verification limitations

The configured test database was inspected with read-only queries. No password, secret, personal contact data, or session token was selected. No CMS login, authorized browser session, frontend network capture, or production database access was available. Therefore, UI reproduction and production-state validation remain not verified. No code, database, schema, permission, or environment changes were made.
