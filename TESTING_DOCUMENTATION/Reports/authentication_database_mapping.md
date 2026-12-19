# Authentication Database Mapping

**Scope:** SQL schema inspection and source-to-Mongoose mapping only. No database connection, record query, write, migration, or schema change was performed. Seed values, personal data, and password hashes are omitted.

## 1. CMS administrator: `tbl_admin`

SQL DDL is in `nutanclg_db.sql` at `CREATE TABLE tbl_admin`. CodeIgniter uses `COMM_ADMIN = tbl_admin`. MERN `server/src/modules/admin/admin.model.js` maps `Admin` to the same collection name.

| Concern | Original SQL fields | Original use | MERN fields/use |
|---|---|---|---|
| Identity/status | `admin_id`, `admin_username`, `admin_status`, `admin_upm_id`, `admin_designation` | Admin identity, active check, base role/designation | `admin_id`, `admin_username`, `admin_status`, role/designation in `Admin`; active privilege is resolved separately |
| Password | `admin_password` (DDL comment says SHA-256), `admin_password_new` | Admin login/change/reset uses SHA-256-era value | `password_hash` is a separate bcrypt field; login only selects/checks `password_hash`. No fallback/upgrade from `admin_password` was found |
| Failed login | `admin_failed_login_attempts`, `admin_last_failed_login` | CodeIgniter 3/10-minute attempt check | MERN login uses `failed_login_attempts`, `last_failed_login`, `locked_until`; the SQL-named counter is defined in the Mongoose model but not used by `authenticateAdmin` |
| Reset/expiry | `admin_pass_verify_code`, `exp_verify_date`, `last_update_password_date` | Recovery token and 45-day expiry | `password_reset_token_hash`, `password_reset_expires`, `password_updated_at`; reset updates `last_update_password_date`, but login does not enforce expiry |
| Mobile/email verification | `admin_mobile_verification_code/status/date`, `admin_email_verification_code/status/date` | Profile verification and SSO email status | Original fields remain modeled; MERN implements mobile verification only, not email verification |
| Login OTP | `login_admin_mobile_otp`, `login_admin_mobile_otp_date`, `login_admin_mobile_otp_status` | CMS login OTP, currently gated off in CodeIgniter source | Fields remain in model, but MERN auth routes do not implement admin login OTP |
| Session token | `login_auth_token` | CodeIgniter single-current-token check | MERN uses `auth_token_version`; `login_auth_token` remains a legacy field but is not the MERN session authority |
| Profile state | `is_new_user`, `is_transfer`, `admin_image`, names/contact | Onboarding, transfer, profile photo and contact values | Existing fields are modeled; current profile service reads/writes identity/contact/onboarding fields. No profile-photo upload endpoint was found |

### Credential cutover risk

MERN's bcrypt hash is not derivable from the SQL SHA-256 value. The MERN login service does not check `admin_password`, and its counter uses differently named fields. Before cutover, establish how existing admin accounts acquire `password_hash`, how lockout data is treated, and whether any other legacy client still writes the SQL fields. Do not mass-update accounts or reset passwords as an audit action.

## 2. CMS profile details and history

| SQL table | Authentication/profile fields | Original use | MERN mapping |
|---|---|---|---|
| `tbl_admin_user_detail` | `fk_admin_id`, `fk_department_id`, `employee_id`, `alternate_mobile_no`, `alternate_email`, `additional_charge`, `status`, audit dates/users | Profile supplements to `tbl_admin` | `AdminDetail` in `server/src/modules/adminMapping/adminDetail.model.js`; profile service loads by `fk_admin_id` and upserts allowed fields |
| `tbl_admin_user_history` | `fk_admin_id`, `fname`, `lname`, contact/detail snapshot, `status`, audit dates/users | Profile/transfer history | `UserHistory` in `server/src/modules/user/userHistory.model.js`; profile service scopes history to authenticated admin |
| `tbl_admin_privilege` | Admin/role/designation/department and assignment date/status/default fields | Role assignments and active privilege | MERN role/privilege assignment models and active privilege middleware resolve the current role; role is not editable through self-profile |

The CodeIgniter profile controller updates the profile record and then updates history through separate model calls. MERN's current profile service groups admin/detail/history writes in a Mongo session transaction. Runtime transaction support was not tested.

## 3. OTP and security-event tables

| SQL table/fields | Purpose identified in source | MERN status |
|---|---|---|
| `tbl_admin_otp_verification` (`mobile`, `verification_code`, status/time/template fields) | Generic/admin OTP verification used by AJAX flows; distinct from `tbl_admin.login_admin_mobile_otp` | No equivalent general API identified |
| `tbl_admin_password_events_log` | Password/login event schema; source references show a regeneration event insert in `Ajaxmaster`, not a complete event trail for every password flow | No direct equivalent event trail in auth service identified |
| `tbl_user_otp_verification` | Generic non-admin OTP table according to DDL comment | No registered-user OTP authentication module identified in MERN |

The main CodeIgniter login/profile OTP implementations store codes directly on `tbl_admin`/`tbl_users`; the presence of the generic OTP table does not mean those flows use it.

## 4. Registered users: `tbl_users`

SQL DDL at `CREATE TABLE tbl_users` includes:

- Identity and account status: `user_id`, `username`, `user_type`, `status`.
- Credentials: `user_password`.
- Recovery: `user_pass_verify_code`, `exp_verify_date`.
- Login throttling: `user_failed_login_attempts`, `user_last_failed_login`.
- Email verification: `user_email_verification_code`, `user_email_verification_status`, `user_email_verification_date`.
- Mobile verification: `user_mobile_verification_code`, `user_mobile_verification_status`, `user_mobile_verification_date`.
- Login OTP: `login_user_mobile_otp`, its date/status fields, and `login_otp_enable_disable_status`.
- Account unlock: `user_account_unlock_otp` and `user_account_unlock_otp_date`.
- Session/token values: `access_token`, `user_auth_token`, corresponding timestamps.

CodeIgniter `Authlocaluser`/`UserModel` authenticate this collection and manage these values. MERN's `FrontUser` model also maps to `tbl_users`, but its routes require CMS-admin authentication/privilege and implement listing/detail/contact/status management. It is not a portal-user credential model: it does not authenticate `user_password`, issue a user session, or implement the recovery/OTP fields above.

## 5. MERN-only auth fields

`Admin` declares authentication extensions on the existing `tbl_admin` collection:

- `password_hash`, `password_updated_at`
- `failed_login_attempts`, `last_failed_login`, `locked_until`
- `auth_token_version`
- `password_reset_token_hash`, `password_reset_expires`

The source model declaration itself does not prove a live MongoDB migration or populated values. This audit did not inspect MongoDB records or alter schemas/data.

## 6. Evidence and handling

- SQL field names above are taken from table DDL, not the included `INSERT` rows.
- No identifiers, contact details, password values/hashes, OTPs, tokens, or provider credentials from seed data are reproduced.
- For the complete workflow comparison, see [authentication_mern_gap_report.md](./authentication_mern_gap_report.md). Delivery details are in [authentication_email_sms_audit.md](./authentication_email_sms_audit.md).
