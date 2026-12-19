# Admin Master Database Mapping

## SQL-to-Mongo mapping

| Concern | Original SQL structure | MERN collection/model | Mapping notes |
|---|---|---|---|
| Administrator's primary role | `tbl_admin.admin_id`, `admin_upm_id`, `admin_status` | `tbl_admin` / `Admin` | Numeric `admin_upm_id` points to the role's numeric ID. MERN adds authentication fields but retains these legacy identifiers. |
| Role and menu privileges | `tbl_user_previlege_master.upm_id`, `upm_name`, `upm_range`, `isdelete`; role history table | `tbl_user_previlege_master` / `Role` | MERN uses `id` in the document as the counterpart of SQL `upm_id`; `upm_range` remains a comma-separated list of menu IDs. |
| Additional/time-bounded user roles | `tbl_admin_privilege.id`, `fk_admin_id`, `fk_upm_id`, `fk_department_id`, `fk_designation_id`, dates, scope, status/default/delete | `tbl_admin_privilege` / `PrivilegeAssignment` | Same collection/table name and principal field names. MERN also retains legacy and transitional scope fields. |
| Department profile | `tbl_admin_user_detail.fk_admin_id`, `fk_department_id`, employee and contact fields | `tbl_admin_user_detail` / `AdminDetail` | Department profile is separate from the role assignment. |
| Department master | `m_department.department_id`, names, `department_status`, string `is_delete` | `m_department` / `Department` | MERN lookup filters `department_status: 1` and `is_delete: "0"`. |
| Menu hierarchy | `tbl_menus.id`, `p_menu_id`, `controller_name`, `is_active`, order and display metadata | `tbl_menus` / `Menu` | Hierarchical display and module IDs are preserved. |
| Access List | `tbl_auth_controller_function.id`, `menu_id`, `auth_function_name`, status and audit fields | `tbl_auth_controller_function` / `AccessList` | One Access List entry per menu is enforced by application validation/model uniqueness. |
| Role-to-function ACL | `tbl_auth_acl.auth_id`, misspelled legacy `priviledge_id`, `menu_id`, `auth_function`, status | `tbl_auth_acl` / `ACL` | Role+menu pair is checked in service logic; the misspelled SQL field name is retained. |
| Audit history | `tbl_menus_log`, `tbl_user_previlege_master_log`, `tbl_auth_controller_function_log`, `tbl_auth_acl_log`, `tbl_admin_privilege_log` | Corresponding `*Log` models | Current services write audit history for these administrative changes. |

## Original SQL dependencies

- `tbl_admin.admin_upm_id` references a role ID logically; no foreign-key constraint was shown in the supplied schema.
- `tbl_admin_privilege.fk_admin_id` and `fk_upm_id` associate an administrator with a role for a period and optional organizational scope.
- `tbl_auth_controller_function.menu_id` associates the Access List function-name set with a menu.
- `tbl_auth_acl.priviledge_id` plus `menu_id` associates a role with the permitted function names for that module.
- The SQL `user_acl` view joins ACL rows with menu and role metadata. The `check_auth_pro` procedure queries this view after checking the Access List; role ID 1 is explicitly exempted.
- The Department master is queried independently by `department_id`; `tbl_admin_user_detail.fk_department_id` stores the department association.

## Read-only test database observations

Database: `nutancollege_cms_test` (local development/test configuration; not production evidence).

| Read-only observation | Result |
|---|---|
| Role records | The targeted query for IDs 1–6 returned active IDs 1–4: 1 Super Admin, 2 Administrator, 3 Publisher, 4 Editor. No active records for IDs 5 or 6 were returned; ID 7 was not included in that query. |
| Super Admin primary account | One active administrator has `admin_id=1`, `admin_upm_id=1`. No privilege-assignment row was found for that account, so the resolver uses its primary-role fallback. |
| Role ranges | Role 1 has 72 menu IDs and contains Admin Master IDs 2, 6, 7, 8 and 9 plus ID 203. Role 2 has 45 menu IDs; it contains the Admin Master parent ID 2 but not child IDs 6–9. |
| Role-1 assignment | One active, undeleted assignment has ID 19, target administrator ID 90, `fk_upm_id=1`, `is_default=0`, and a 2026-12-15 through 2026-12-25 window. The associated administrator record has primary role ID 4 and active status. |
| Access List and ACL | 41 Access List documents exist, 40 active. Two active ACL rows exist, for role IDs 1 and 2. |
| Departments | 51 documents match the active lookup filter `department_status=1` and `is_delete="0"`. |
| Admin Master menu records | IDs 2/6/7/8/9 are Admin Master, Role Management, Admin Menu, Access List and Assign User Access; IDs 24/25 are Manage Dept User and User & Role Mapping. |

Only `listCollections`, projected `find`/`findOne`, `countDocuments`, and aggregation reads were issued. No user identity fields beyond numeric internal IDs and role/status fields were selected; no writes were performed.

## Role ID conflict

The code constants in `application/config/constants.php` define ID 3 as `CMS_USER`, 4 as `DEPARTMENT`, 5 as `CMO`, 6 as `CS`, and 7 as `MIS`. In contrast, the provided SQL role seed and the current Mongo test database name IDs 3 and 4 Publisher and Editor. The targeted test-database query returned no active IDs 5 or 6; ID 7 was not included in that query. The MERN `UserManagement.jsx` fallback labels ID 3 CMS User and ID 4 Department, while its database-backed dropdown uses actual role names. The backend still treats ID 4 as the department role. This is a source/data contract conflict, not a basis for changing live data during this audit.
