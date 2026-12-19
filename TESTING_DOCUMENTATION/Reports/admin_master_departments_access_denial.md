# Departments Access Denial Investigation

## Reported error

`You are not authorized to access departments.`

## Source-backed root cause

This message is returned by `server/src/modules/adminMapping/adminMapping.controller.js` only when `getDepartmentsForUserCreation` throws `DEPARTMENT_ACCESS_DENIED`.

The service has this rule:

- Convert `req.activePrivilege.role_id` to a number.
- Permit the request only if the active role is ID 2.
- For any other active role, throw `DEPARTMENT_ACCESS_DENIED`.

The controller maps that error to HTTP 403 and the exact message above. This is not a MongoDB lookup error.

## Frontend request path

### User creation form

`client/src/features/user/UserManagement.jsx` calls `fetchDepartments()` when the add form is open and selected `form.pid` is 4. `client/src/services/userService.js` sends `GET /admin-mapping/departments`.

### User edit form

`client/src/features/user/UserEdit.jsx` fills `form.pid` from the saved user's `admin_upm_id`. If that value is 4, it calls the same Departments endpoint. This effect does not first check that the current actor has active role ID 2.

The user edit route is protected by authentication, but `getUserById` accepts any valid active role ID and fetches the requested administrator; it does not limit the target by the caller's role. Therefore, a Super Admin or another authenticated role can reach an ID-4 record and trigger the Departments request, which the API then denies.

## Data mismatch and read-only findings

- The current test database has 51 active department records matching the backend's lookup filter. The collection is present and populated.
- Its active role records identify ID 4 as **Editor**, not Department.
- The supplied SQL seed also names role 4 Editor, while `constants.php` defines ID 4 as `DEPARTMENT`.
- `UserManagement.jsx` fallback labels ID 4 Department and both the client and backend condition department behavior on ID 4.
- The test database has an active administrator ID 1 with primary role ID 1. It also has active administrator ID 90 with primary role ID 4 and active role-1 assignment ID 19 dated 2026-12-15 through 2026-12-25. The assignment is non-default and was added by administrator ID 1. No conclusion about production data or intent is inferred.

## Conclusion

The exact 403 condition is **active role ID other than 2**, not a missing department record. The edit form makes the request based on the target user's role ID 4, while the API authorizes based on the current actor's active role. The role ID/name conflict means the form may request Department data for an Editor. A likely reproducible path is an authenticated non-ID-2 actor opening an ID-4 user edit page; this is supported by code and test-database state, but no browser/network reproduction was performed.

## What remains unverified

- No authorized CMS session was available, so the network request status/body and on-screen behavior were not captured.
- No authenticated live route was exercised.
- No production database was accessed.
- No department, role, account or assignment record was modified.

## Recommended correction after separate approval

1. Confirm the authoritative role ID/name mapping and intended department-user workflow against the college's approved data.
2. Derive department-field visibility from that canonical mapping instead of hard-coding ID 4.
3. Define which active roles may load department options, including the authorized edit workflow; do not simply remove the backend check.
4. Enforce user target/role scopes on the backend, then test create and edit requests as role IDs 1, 2 and 4.
