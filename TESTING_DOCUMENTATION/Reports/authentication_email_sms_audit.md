# Authentication Email and SMS Audit

**Audit date:** 2026-12-18
**Important:** No message was sent during this audit. No secret `.env` values or key-file contents were read. Source-code status is not delivery evidence.

## 1. CodeIgniter email

### Transport implementation status

- `application/core/MY_Controller.php::sendEmail()` currently returns `status: TRUE` for a nonempty recipient without calling an email transport. In development it also returns success without delivery.
- The calls to `_send_phpmailer_email()` / `_send_codeigniter_email()` are commented out in the public `sendEmail()` implementation. Transport methods and SMTP configuration fields exist in the file but are not evidence that the active method dispatches mail.
- Values from those source configuration blocks are deliberately not reproduced in this report. They resemble placeholders and should not be reused.
- Therefore, any caller checking only `sendEmail()['status']` can display “sent” even when no email was attempted.

### Authentication email call sites

| Call site | Intended message | Source behavior and evidence |
|---|---|---|
| Admin forgot password (`manage/Authuser.php`) | Reset link | Email branch is behind literal `false`; development sets email status true. In production the reset path instead attempts SMS when a mobile is present. |
| Admin email OTP (`Ajaxmaster::getEmailOtp`) | Verification code | Writes code/status and invokes `sendEmail()` outside development, but its response marks status true after the database update without relying on mail-delivery success. Development exposes the OTP in the response. |
| Registered-user forgot password (`user/Authlocaluser.php`) | Reset link | Calls email template/sender outside development; development treats email as successful and exposes a local reset link. Success decision is tied to email status; SMS result is not a reliable success condition. |
| Registered-user email verification/resend | Verification link/code | Calls `sendEmail()` through `_sendEmailForVerification()`. The returned success value inherits the no-send stub behavior. |
| Password-change and system-change notifications | Notification | Call the same sender method; source call does not prove dispatch. |
| CMS login OTP email | OTP copy | Conditional for selected roles only; uses the same no-send helper. |

MERN has no email transport/service or email verification endpoints. No SMTP provider configuration or live sending capability was found in the authentication source. Do not claim reset/email-OTP delivery based on a success response.

## 2. CodeIgniter SMS

### Transport

- `application/core/MY_Controller.php::smsapi()` builds an MPSeva request and calls the government SMS endpoint outside development.
- The request depends on MPSeva username/password/signature configuration and the source-defined template ID/content. Some fallback values are present in source; their values are intentionally omitted. They should be treated as sensitive and not copied into new code.
- The helper interprets a response beginning with the provider's expected status code as success. That is a provider/API response, not handset receipt or user confirmation.
- In development, the helper returns true without contacting the gateway. Some callers append the generated OTP to the response, so development “sent” messages are simulated.

### Authentication SMS call sites

- CMS admin mobile verification (`Ajaxmaster::getMobileOtp`).
- Conditional CMS admin login OTP (`Authuser::getAdminOtpCode` and `Ajaxmaster::getLoginOtpAdmin`).
- Registered-user login OTP and mobile verification.
- Registered-user account unlock.
- Admin/registered-user password-reset links in production.
- Password-change/system-change notifications.
- Several message bodies are loaded from `M_NOTIFICATION_TEMPLATE` by helper functions, with OTP/name/time placeholders substituted at runtime; actual message content and provider-side template registration are database/environment dependencies, not verified here.

Source templates state OTP validity, but several verification paths do not compare the code's stored date with an expiry threshold. Resend controls may impose a client-side delay, which is not a server-side rate limit.

## 3. MERN SMS

`server/src/modules/auth/passwordResetSms.service.js` defines an MPSeva client using process environment names:

- `MPSEVA_SMS_USERNAME`
- `MPSEVA_SMS_PASSWORD_SHA1`
- `MPSEVA_SMS_KEY_SUFFIX`

It posts form-encoded content with a timeout and treats the expected gateway response status as accepted.

| Flow | Development behavior | Non-development behavior | Delivery conclusion |
|---|---|---|---|
| Admin password reset | Returns a reset link from the controller; no SMS required | Sends reset link to registered mobile if configured; controller catches send failures, clears token, then still returns generic success response | No delivery was tested; response intentionally avoids account enumeration and does not prove dispatch |
| CMS profile mobile OTP | Returns `sent: false` / unavailable; does not reveal simulated OTP | Sends 6-digit code; challenge is stored hashed in the authenticated session for 10 minutes | No live provider result tested |
| Admin CMS login OTP | Not implemented | Not implemented | Missing |
| Email reset/verification | No email service | No email service | Missing |
| Registered-user OTP/recovery | No registered-user auth endpoint | No registered-user auth endpoint | Missing |

### Reliability/security observations

- Password-reset delivery errors are caught and logged, the token is cleared, but the endpoint returns the same generic 200 response. This is suitable for account-enumeration resistance but should be distinguished from actual successful delivery in internal observability and support procedures.
- The reviewed reset controller logs debug metadata (`NODE_ENV`, whether an admin was found, and whether a mobile exists). It does not log the password or token, but this debug log is unnecessary authentication-state telemetry and should be removed/controlled in a separately approved implementation phase.
- The provider configuration, template registration, sender permissions, production network access, and real-device receipt were not validated.

## 4. Evidence limits and recommendations

1. Do not treat either legacy `sendEmail()` status or development `smsapi()` status as delivery evidence.
2. Before implementation, obtain authorized email/SMS provider configuration and test credentials through approved secret storage; do not place secrets in source or audit documentation.
3. Use server-side expiry, attempt limits, resend limits, and hashed single-use OTPs for every OTP flow. Do not return OTP values outside an explicitly isolated test environment.
4. Distinguish “request accepted by provider” from “delivery confirmed.” Define auditable response states and safe support messaging.
5. Do not change providers, templates, or message content during this audit. See [authentication_implementation_plan.md](./authentication_implementation_plan.md).
