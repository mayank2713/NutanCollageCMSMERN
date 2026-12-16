
import crypto from "node:crypto";

const SMS_GATEWAY_URL =
  "https://msdgweb.mgov.gov.in/esms/sendsmsrequestDLT";

export async function sendPasswordResetSms({
  mobile,
  name,
  resetUrl,
}) {
  // Match the original CodeIgniter development behavior.
  if (process.env.NODE_ENV === "development") {
    return true;
  }

  const username = process.env.MPSEVA_SMS_USERNAME;
  const password = process.env.MPSEVA_SMS_PASSWORD_SHA1;
  const keySuffix = process.env.MPSEVA_SMS_KEY_SUFFIX;

  const senderId = "MPSEVA";
  const keyPrefix = "DITMP-MPSEVA";
  const templateId = "1307170263657076811";

  if (!username || !password || !keySuffix) {
    throw new Error("MPSeva SMS configuration is incomplete.");
  }

  if (!mobile || !resetUrl) {
    throw new Error("Mobile number and reset URL are required.");
  }

  // Preserve the original DLT message wording.
  const content =
    `Dear ${name}, Please Click on ${resetUrl} for password reset. ` +
    "If you have not requested this password reset than please ignore this SMS-MPSEVA";

  const signature = crypto
    .createHash("sha512")
    .update(keyPrefix + senderId + content + keySuffix)
    .digest("hex");

  const formData = new URLSearchParams({
    username,
    password,
    senderid: senderId,
    smsservicetype: "otpmsg",
    mobileno: String(mobile).trim(),
    bulkmobno: "bulkmobno",
    content,
    key: signature,
    templateid: templateId,
  });

  const response = await fetch(SMS_GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formData,
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`MPSeva gateway HTTP error: ${response.status}`);
  }

  const responseText = (await response.text()).trim();

  if (responseText.split(",")[0].trim() !== "402") {
    throw new Error("MPSeva SMS gateway rejected the request.");
  }

  return true;
}
