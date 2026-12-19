# Authentication Implementation Plan

**Status:** Proposed only. This is an audit deliverable; no authentication implementation was performed. Phase 2 requires separate user approval.

## Principles and prerequisites

1. Keep CMS-admin authentication (`tbl_admin`) and registered-user authentication (`tbl_users`) as separate identity domains unless a formally approved architecture says otherwise.
2. Do not copy legacy plaintext/hash/OTP/session behavior just to obtain superficial parity.
3. Do not modify records or run a bulk credential migration until there is an approved backup, mapping, rollback, and account-recovery plan.
4. Obtain provider credentials through approved secret storage. Do not put keys in source, docs, logs, or test output.
5. A provider API response is not proof of handset/email inbox delivery. Define service states, retry behavior, observability, and support messages.
6. Add tests at service/controller boundaries before production rollout; run authorized browser flows in a non-production environment.

## Recommended sequence

### Phase 0 — Approval, environment, and identity decisions

**Depends on:** Explicit Phase 2 authorization.

- Confirm which users authenticate in the MERN application: CMS administrators only, registered portal users, or both.
- Confirm supported CMS identifiers (username only versus original username/email/mobile).
- Confirm whether password expiry remains mandatory and the desired expiry window.
- Confirm whether admin login OTP/MFA is required. The current CodeIgniter normal-login path has OTP disabled.
- Decide concurrent-session policy and whether logout should revoke the current session only or all sessions.
- Obtain approved development/staging accounts, MongoDB replica-set capability if profile transactions are retained, and provider sandbox access.
- Keep original SSO keys/config out of source-control and do not inspect or copy secret values during audit.

**Exit criteria:** Signed-off behavior matrix and authorized test environment.

### Phase 1 — Admin credential and lockout compatibility

**Depends on:** Phase 0.

- Establish whether existing `tbl_admin` documents contain only legacy `admin_password` or also `password_hash`; verify through an authorized, read-only data review.
- Choose a migration strategy: controlled one-time password reset, staged bcrypt rehash after a verified legacy login, or other approved method. Never compare/store plaintext passwords.
- Map legacy `admin_failed_login_attempts/admin_last_failed_login` into the fields used by MERN, or consolidate field names so both login and admin tooling use one representation.
- Align the accepted identifier set with the approved decision.
- Add tests for active/inactive accounts, identifiers, old credential states, lockout threshold/window, lock expiry, and reset-on-success.

**Exit criteria:** Existing authorized test admins can authenticate through the documented transition without bypassing the selected hash policy.

### Phase 2 — Reset, expiry, and session behavior

**Depends on:** Phase 1 and approved policy from Phase 0.

- Implement/reset the 45-day source-backed password-expiry rule or formally remove it from the migration scope.
- Ensure null/invalid `last_update_password_date` has an explicit behavior.
- Validate reset token hash, expiry, single use, CAPTCHA consumption, password policy, and token-version invalidation.
- Ensure provider failure does not create a usable reset token while returning operationally misleading success to support staff; preserve generic public responses to prevent account enumeration.
- Decide and implement concurrent-session invalidation for login/logout/reset/password change.
- Add integration tests for expired links, reused links, SMS unavailable, unchanged/current sessions, and other-session revocation.

**Exit criteria:** Reset/expiry/session tests pass in staging with no actual message delivery claimed unless verified.

### Phase 3 — Email/SMS service foundation

**Depends on:** Phase 0 provider approvals; can be developed in parallel with Phase 2 after contracts are agreed.

- Replace CodeIgniter success-stub assumptions only where migration requires behavior; do not preserve “sent” responses when no send occurred.
- Define provider service interfaces and configuration using environment/secret storage.
- Verify registered templates, sender IDs, URLs, request signing, timeouts, retries, rate limits, and provider error handling.
- Add unit tests using mocked providers plus controlled provider-sandbox tests. Never use a real user's contact details for tests without authorization.
- Ensure no debug logging includes tokens, passwords, OTP values, full phone/email values, or unnecessary existence details.

**Exit criteria:** Tests distinguish queued/accepted/failed from confirmed delivery; operators can diagnose failures without exposing secrets.

### Phase 4 — Admin MFA and profile verification

**Depends on:** Phase 1 and Phase 3. MFA also depends on the policy decision from Phase 0.

- If required, implement a pending-authentication state for CMS login OTP with server-side expiry, resend throttling, attempt limits, one-time consumption, and post-verification session creation.
- Keep profile mobile verification separate from login MFA.
- Decide if admin email verification is mandatory. If so, add a visible page flow, authenticated self-only API, token/OTP expiry, single use, and delivery handling.
- Preserve the source rule that populated primary email/mobile values are not self-edited unless a separately approved change process exists.
- Run authorized profile persistence, reload, CAPTCHA, mobile/email verification, and administrator-role tests.

**Exit criteria:** Profile state survives GET/refresh and verification only succeeds for the authenticated account and current contact value.

### Phase 5 — Registered-user authentication workstream

**Depends on:** Phase 0 identity decision and Phase 3 provider foundation; separate from CMS-admin routes.

- Inventory `tbl_users.user_type` values and which roles may use each portal.
- Define username/email/mobile handling and explicitly enforce the selected `user_type`.
- Implement separate login, session, password reset, lockout/account-unlock, OTP, profile, email/mobile verification, and logout contracts.
- Decide which source behaviors are still required (OTP flag, mobile gate, email gate, account unlock, password policy) and which are obsolete.
- Use bcrypt/modern password hashes and a planned transition for legacy registered-user hashes; do not mix portal-user auth into the admin `AuthContext`.
- Add route, service, UI, and end-to-end tests for every identity type and account state.

**Exit criteria:** A portal user can complete the approved registration/login/recovery lifecycle independently of CMS admin auth.

### Phase 6 — MP SSO (only if still required)

**Depends on:** Phase 0 decision, official MP SSO protocol, approved key provisioning, and a test tenant.

- Obtain current provider documentation for audience/issuer, callback URL, signed claims, nonce/state, expiry, key rotation, logout, role mapping, and error responses.
- Use a supported modern validation mechanism; do not copy the CodeIgniter fixed-IV/MD5 checksum implementation.
- Keep the callback isolated from password login and require explicit identity-to-admin mapping.
- Add replay, expired assertion, invalid signature, wrong audience, duplicate callback, and unauthorized role tests.

**Exit criteria:** Provider-approved sandbox callback and security review pass.

## Cross-phase acceptance checklist

- Admin and registered-user accounts cannot cross-authenticate accidentally.
- CAPTCHA is server-verified, single-use, and independently rate-limited where required.
- Failed-login lockout fields are consistent with stored legacy data.
- Password hashes are modern and never logged or returned.
- Reset tokens and OTPs are hashed, expiring, single-use, attempt-limited, and tied to the correct user/contact/session.
- Email/SMS errors are surfaced accurately to internal monitoring while public responses avoid account enumeration.
- Session fixation protection, cookie attributes, account deactivation, logout, and all-session invalidation match the approved policy.
- All API routes enforce authentication/authorization appropriate to the identity domain.
- Tests cover feature behavior, error paths, provider-unavailable paths, and refresh/persistence.
- Backups, rollback, user communication, support process, and production cutover are approved before modifying live records.

## Explicit hold

Do not begin any implementation, data conversion, provider setup, authentication configuration change, or live test until the user separately approves Phase 2 and its scope.
