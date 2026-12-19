import { createCipheriv, createDecipheriv, createHash } from "node:crypto";

const LEGACY_METHOD = "AES-256-CBC";
const BASE64_PATTERN =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

export function getLegacyMessageIdConfig(env = process.env) {
  const method = String(env.LEGACY_MESSAGE_ID_ENCRYPT_METHOD || "")
    .trim()
    .toUpperCase();
  const secretKey = env.LEGACY_MESSAGE_ID_SECRET_KEY;
  const secretIv = env.LEGACY_MESSAGE_ID_SECRET_IV;

  if (
    method !== LEGACY_METHOD ||
    typeof secretKey !== "string" ||
    !secretKey ||
    typeof secretIv !== "string" ||
    !secretIv
  ) {
    return null;
  }

  return { method, secretKey, secretIv };
}

function decodeBase64(value) {
  if (
    typeof value !== "string" ||
    !value ||
    value.length % 4 !== 0 ||
    !BASE64_PATTERN.test(value)
  ) {
    return null;
  }

  const decoded = Buffer.from(value, "base64");
  return decoded.toString("base64") === value ? decoded : null;
}

function getKey(secretKey) {
  const hash = createHash("sha256").update(secretKey, "utf8").digest("hex");
  return Buffer.from(hash.slice(0, 32), "utf8");
}

function getIv(secretIv) {
  const hash = createHash("sha256").update(secretIv, "utf8").digest("hex");
  return Buffer.from(hash.slice(0, 16), "utf8");
}

function encodeLegacyMessageId(value, config) {
  const cipher = createCipheriv(
    config.method,
    getKey(config.secretKey),
    getIv(config.secretIv)
  );
  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]).toString("base64");
  return Buffer.from(encrypted, "utf8").toString("base64");
}

export function decodeLegacyMessageId(token, config) {
  const encryptedBase64 = decodeBase64(token)?.toString("utf8");
  if (!encryptedBase64) return null;

  const ciphertext = decodeBase64(encryptedBase64);
  if (!ciphertext || ciphertext.length === 0 || ciphertext.length % 16 !== 0) {
    return null;
  }

  let plaintext;
  try {
    const decipher = createDecipheriv(
      config.method,
      getKey(config.secretKey),
      getIv(config.secretIv)
    );
    plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }

  if (!/^[1-9]\d*$/.test(plaintext)) return null;
  const id = Number(plaintext);
  if (!Number.isSafeInteger(id) || id < 1) return null;
  return encodeLegacyMessageId(plaintext, config) === token ? id : null;
}
