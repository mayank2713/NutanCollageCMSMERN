# Authentication Flow Map

**Basis:** Static source trace only. No live credentials, providers, or database were exercised. `CI` below means the original CodeIgniter implementation.

## 1. CodeIgniter CMS administrator password login

```mermaid
flowchart TD
    A[GET /manage] --> B[Authuser::index renders admin login]
    B --> C[reload_captcha: 6-char answer stored in CI session]
    C --> D[Browser applies SHA-256 challenge transform to password]
    D --> E[POST Authuser/checkLogin with username, password, valid, CAPTCHA]
    E --> F{Form validation and session CAPTCHA pass?}
    F -- no --> G[Flash validation message; redirect /manage]
    F -- yes --> H[UserModel::login lookup by username OR email OR mobile]
    H --> I{Account/password/attempt check}
    I -- invalid --> J[Update failed counter when filter matches; redirect]
    I -- valid --> K[Reset counter; write login_auth_token; resolve privilege data]
    K --> L{45-day password expiry reached?}
    L -- yes --> M[Write reset code and redirect to reset]
    L -- no --> N[Create AUTH_USER session]
    N --> O{Normal password OTP branch}
    O -- current source guards false --> P[Dashboard]
```

**Notes**

- The view calls itself a username login, but `UserModel::login()` accepts email and mobile as well.
- `IS_LOGIN_OTP_ENABLED` is currently `0`; the password-login OTP branches also contain literal `false` guards.
- The model stores a single `login_auth_token` per admin. `Admin_Controller::loginTokenAuth()` checks it before protected controller access.
- The browser-side hash transform is not a replacement for a modern password hash; SQL admin passwords are SHA-256 values.

## 2. CodeIgniter CMS admin forgot/reset and forced expiry

```mermaid
flowchart TD
    A[POST manage/forgot-pwd] --> B[CAPTCHA + identifier validation]
    B --> C[Find active tbl_admin by email/mobile/username]
    C --> D[Write admin_pass_verify_code + exp_verify_date]
    D --> E{Environment}
    E -- development --> F[Email is treated as successful; local reset link is shown]
    E -- production --> G[Attempt MPSeva SMS if mobile exists]
    E -- other --> H[Email dispatch branch is guarded false]
    F --> I[GET reset-password link]
    G --> I
    I --> J[UserModel::getForgotRecord accepts 720-minute window]
    J --> K[POST new password + confirmation + CAPTCHA]
    K --> L[Write SHA-256 password; clear reset code; update last_update_password_date]
    L --> M[Redirect to /manage]
    N[Successful password authentication] --> O{Age >= EXPIRYDAYS, 45 days?}
    O -- yes --> D
```

**Delivery caveat:** `MY_Controller::sendEmail()` returns a success-shaped response without sending mail. Production SMS request/response is not equivalent to confirmation of handset delivery.

## 3. CodeIgniter CMS login OTP

```mermaid
flowchart TD
    A[Admin already has AUTH_USER session] --> B[Authuser::mobileOtpAuth]
    B --> C[Generate/store login_admin_mobile_otp]
    C --> D{Development?}
    D -- yes --> E[Do not send SMS; OTP can appear in response]
    D -- no --> F[Request MPSeva SMS]
    F --> G[Render mobile_otp_verification view]
    G --> H[POST check-adm-otp-auth with OTP + CAPTCHA]
    H --> I[Check admin ID and code; no timestamp-expiry predicate]
    I --> J[Clear OTP, set status, mark session logged in]
```

This is not currently invoked by the normal CMS password login: the global enable constant is `0` and the standard-login branches are additionally hard-disabled. The SSO branch can redirect to OTP only if the flag is enabled and its other conditions hold.

## 4. CodeIgniter CMS profile and verification

```mermaid
flowchart TD
    A[Authenticated AUTH_USER] --> B[GET manage/User/profile]
    B --> C[Load own admin row, privilege/designation, detail fields]
    C --> D[POST updateProfile with CAPTCHA]
    D --> E[Validate name and only-empty primary contacts]
    E --> F[Update tbl_admin + tbl_admin_user_detail]
    F --> G[Update tbl_admin_user_history separately]
    G --> H[Render profile success/error]
    B --> I[Visible Get OTP control for unverified mobile]
    I --> J[Ajaxmaster::getMobileOtp writes code/status]
    J --> K[SMS call outside development; development code shown]
    K --> L[POST manage/User/updateMobileOtp]
    L --> M[Check exact 6-digit code and admin ID; mark verified]
    B -. dormant email handler/modal .-> N[getEmailOtp/updateEmailOtp]
    N -. sender reports success without dispatch .-> O[No verified delivery evidence]
```

Profile and history persistence are not one transaction in the original CodeIgniter path. Primary email/mobile fields are disabled in the view once populated. Email OTP markup/controller code exists, but the view has no visible start/verify controls with the IDs used by its JavaScript.

## 5. CodeIgniter registered-user login, OTP, recovery, and account unlock

```mermaid
flowchart TD
    A[GET /login/{encrypted-user-type}] --> B[Render registered-user login]
    B --> C[POST user/checklogin: type, identifier, password, CAPTCHA]
    C --> D[UserModel::login on tbl_users]
    D --> E{Three failures within 10-minute check?}
    E -- yes --> F[Lock message + account-unlock UI]
    E -- no, valid --> G[Create AUTH_LOCAL_USER; write user_auth_token]
    G --> H{IS_LOGIN_OTP_ENABLED, currently 0}
    H -- disabled --> I[OTP gate bypassed in current source]
    H -- enabled --> J[Send login OTP; non-production may show code]
    J --> K[Verify mobile OTP; set IS_LOGED_IN]
    I --> K
    K --> L[User_Controller enforces token, active status, new-user/mobile gates]
    F --> M[AJAX sends unlock OTP to registered mobile]
    M --> N[Verify unlock OTP; clear failed counter]
    C --> O[Forgot password route]
    O --> P[Write user_pass_verify_code; email/SMS branches]
    P --> Q[Hashed reset token; 30-minute lookup]
    Q --> R[Set bcrypt user password; clear reset code]
```

The model's normal web-login query does not constrain the submitted encrypted `user_type`; a separate app-login method does. User email-verification enforcement in `User_Controller` is explicitly disabled by a `FALSE &&` condition. OTP/unlock dates are stored, but the reviewed verification queries do not enforce expiry.

## 6. CodeIgniter MP SSO

```mermaid
flowchart TD
    A[GET manage/Authuser/ldap] --> B[Redirect to MP SSO]
    B --> C[External identity provider POSTs otherAppData]
    C --> D[Read configured key file; decrypt AES payload]
    D --> E[Validate payload expiry, checksum, status, app code]
    E --> F[Find active admin by SSO ID/email]
    F --> G[Create AUTH_USER and write login_auth_token]
    G --> H[Mark email verified by SSO if not already verified]
    H --> I{Mobile verified + non-development + OTP flag enabled?}
    I -- yes --> J[OTP flow]
    I -- no --> K[Dashboard]
```

The login-view LDAP link is commented out. The callback depends on external MP SSO access and an external key file. The old payload validation should not be ported without a separately approved protocol/security review.

## 7. MERN CMS admin authentication and self-profile

```mermaid
flowchart TD
    A[GET /api/auth/captcha] --> B[Store salted CAPTCHA hash in session, 20-minute expiry]
    B --> C[POST /api/auth/login: username, password, CAPTCHA]
    C --> D{Consume CAPTCHA}
    D -- invalid --> E[400; no auth]
    D -- valid --> F[authenticateAdmin: username + bcrypt password_hash]
    F --> G{Failed login lock}
    G -- locked/invalid --> H[401 response]
    G -- valid --> I[Regenerate Express session; store admin ID + token version]
    I --> J[Protected CMS routes check session/token version/active privilege]
    J --> K[/api/profile GET/PUT, password PUT, mobile OTP endpoints]
    K --> L[Profile update is self-only; CAPTCHA; transaction]
    K --> M[Password reset/change increments auth_token_version]
```

Available auth routes are `/api/auth/captcha`, `/login`, `/me`, `/logout`, `/forgot-password`, and `/reset-password`. Profile routes are `/api/profile` (GET/PUT), `/password` (PUT), `/mobile-otp` (POST), and `/mobile-otp/verify` (POST). No registered-user login, CMS login OTP, email-verification, SSO callback, or email-sending route was found.

## 8. Evidence limits

These are control-flow diagrams from source, not a record of runtime results. In particular, they do not prove that the configured database accepts transactions, that MPSeva accepts a real message, or that MP SSO returns a valid callback in the deployed environment.
