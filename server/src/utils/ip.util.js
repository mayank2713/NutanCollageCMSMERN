import net from "node:net";

/**
 * Normalizes a request IP address for safe storage:
 * - Strips IPv4-mapped IPv6 prefix (::ffff:127.0.0.1 -> 127.0.0.1)
 * - Preserves valid IPv4 and native IPv6 addresses without truncation
 * - Returns null for missing or invalid addresses
 */
export function normalizeRemoteAddress(rawIp) {
  if (typeof rawIp !== "string") return null;
  const trimmed = rawIp.trim();
  if (!trimmed) return null;

  const first = trimmed.split(",")[0].trim();
  if (!first) return null;

  if (first.toLowerCase().startsWith("::ffff:")) {
    const mapped = first.slice(7);
    if (net.isIPv4(mapped)) {
      return mapped;
    }
  }

  if (net.isIP(first) !== 0) {
    return first;
  }

  return null;
}
