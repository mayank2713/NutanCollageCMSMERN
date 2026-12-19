import crypto from "node:crypto";

const SMS_GATEWAY_URL =
  "https://msdgweb.mgov.gov.in/esms/sendsmsrequestDLT";

export function normalizeMobileNumber(mobile) {
  const digits = String(mobile || "").replace(/\D/g, "");
  const normalized =
    digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(normalized)) {
    return null;
  }
  return normalized;
}

export function getMpsevaConfig(env = process.env) {
  const enabled = String(env.MPSEVA_SMS_ENABLED || "false").toLowerCase() === "true";
  const username = String(env.MPSEVA_SMS_USERNAME || "").trim();
  const password = String(env.MPSEVA_SMS_PASSWORD_SHA1 || "").trim();
  const keySuffix = String(env.MPSEVA_SMS_KEY_SUFFIX || "").trim();
  const senderId = String(env.MPSEVA_SMS_SENDER_ID || "MPSEVA").trim();
  const templateId = String(env.MPSEVA_SMS_DLT_TEMPLATE_ID || "").trim();
  const serviceType = String(env.MPSEVA_SMS_SERVICE_TYPE || "singlemsg").trim();

  return {
    enabled,
    username,
    password,
    keySuffix,
    senderId,
    templateId,
    serviceType,
  };
}

export function isMpsevaConfigured(env = process.env) {
  const cfg = getMpsevaConfig(env);
  return Boolean(
    cfg.enabled &&
      cfg.username &&
      cfg.password &&
      cfg.keySuffix &&
      cfg.senderId &&
      cfg.templateId
  );
}

export async function sendMpsevaSms(
  { mobile, content, templateId },
  { env = process.env, fetchImpl = fetch } = {}
) {
  const cfg = getMpsevaConfig(env);
  if (!cfg.username || !cfg.password || !cfg.keySuffix || !cfg.senderId) {
    return { ok: false, error: "MPSeva SMS configuration is incomplete." };
  }

  const effectiveTemplateId = String(templateId || cfg.templateId || "").trim();
  if (!effectiveTemplateId) {
    return { ok: false, error: "MPSeva DLT template ID is not configured." };
  }

  const normalizedMobile = normalizeMobileNumber(mobile);
  if (!normalizedMobile) {
    return { ok: false, error: "Invalid mobile number format." };
  }

  const keyPrefix = "DITMP-MPSEVA";
  const signature = crypto
    .createHash("sha512")
    .update(keyPrefix + cfg.senderId + content + cfg.keySuffix)
    .digest("hex");

  const formData = new URLSearchParams({
    username: cfg.username,
    password: cfg.password,
    senderid: cfg.senderId,
    smsservicetype: cfg.serviceType,
    mobileno: normalizedMobile,
    bulkmobno: "bulkmobno",
    content,
    key: signature,
    templateid: effectiveTemplateId,
  });

  try {
    const response = await fetchImpl(SMS_GATEWAY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData,
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return { ok: false, error: `MPSeva gateway HTTP error: ${response.status}` };
    }

    const responseText = (await response.text()).trim();
    const statusCode = responseText.split(",")[0].trim();
    if (statusCode !== "402") {
      return { ok: false, error: `MPSeva SMS gateway rejected the request (${statusCode || "unknown"}).` };
    }

    return { ok: true, code: statusCode };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "MPSeva SMS gateway request failed.",
    };
  }
}

export async function sendPasswordResetSms(
  { mobile, name, resetUrl },
  { env = process.env, fetchImpl = fetch } = {}
) {
  const cfg = getMpsevaConfig(env);
  if (!cfg.enabled) {
    return { ok: false, error: "MPSeva SMS delivery is disabled." };
  }

  if (!mobile || !resetUrl) {
    return { ok: false, error: "Mobile number and reset URL are required." };
  }

  const recipientName = String(name || "User").trim();
  const content =
    `Dear ${recipientName}, Please Click on ${resetUrl} for password reset. ` +
    "If you have not requested this password reset than please ignore this SMS-MPSEVA";

  return sendMpsevaSms(
    {
      mobile,
      content,
      templateId: cfg.templateId,
    },
    { env, fetchImpl }
  );
}

export async function sendMobileVerificationOtp(
  { mobile, otp },
  { env = process.env, fetchImpl = fetch } = {}
) {
  if (String(env.NODE_ENV || "").toLowerCase() === "development") {
    return { ok: true };
  }

  if (!mobile || !otp) {
    return { ok: false, error: "Mobile number and OTP are required." };
  }

  const content =
    `Your OTP for mobile verification is ${otp}. ` +
    "Do not share this OTP with anyone.-MPSEVA";

  return sendMpsevaSms(
    {
      mobile,
      content,
      templateId: env.MPSEVA_SMS_OTP_TEMPLATE_ID || getMpsevaConfig(env).templateId,
    },
    { env, fetchImpl }
  );
}
