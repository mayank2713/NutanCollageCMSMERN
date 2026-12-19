export function getLocalizedValue(record, field, language) {
  return language === "hi"
    ? record?.[`${field}_hi`] || record?.[`${field}_en`] || ""
    : record?.[`${field}_en`] || record?.[`${field}_hi`] || "";
}

export function getPublicAssetPath(directory, filename) {
  const value = String(filename || "").trim();
  if (!value || /^(javascript:|data:)/i.test(value)) return "";
  if (/^(https?:)?\/\//i.test(value) || value.startsWith("/")) return value;

  const parts = value.split(/[\\/]/);
  if (parts.some((part) => part === "..")) return "";
  return `/${directory}/${parts.map(encodeURIComponent).join("/")}`;
}

export function getSiteName(settings, language) {
  if (language === "hi") {
    return settings?.website_name_hi
      || settings?.website_name
      || "Sarojini Naidu Govt. Girls";
  }
  return settings?.website_name_en
    || settings?.website_name
    || "Sarojini Naidu Govt. Girls";
}

export function getSiteTagline(settings, language) {
  const localizedTagline = language === "hi"
    ? settings?.tag_line_hi
    : settings?.tag_line_en;
  return localizedTagline || settings?.tagline || settings?.tag_line_en ||
    "P.G. Autonomous College, Bhopal";
}

export function getSafePublicLink(value) {
  const link = String(value || "").trim();
  if (!link || link === "#" || /^(javascript:|data:)/i.test(link)) return "";
  if (/^(https?:)?\/\//i.test(link) || link.startsWith("/") || link.startsWith("#")) {
    return link;
  }
  return `/${link.replace(/^\/+/, "")}`;
}
