const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "youtu.be",
]);

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export function getYouTubeVideoId(value) {
  let url;
  try {
    url = new URL(String(value || "").trim());
  } catch {
    return "";
  }

  const host = url.hostname.toLowerCase();
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    !YOUTUBE_HOSTS.has(host)
  ) {
    return "";
  }

  const videoId = host === "youtu.be"
    ? url.pathname.split("/").filter(Boolean)[0] || ""
    : url.pathname === "/watch"
      ? url.searchParams.get("v") || ""
      : url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/)?.[1] || "";

  return VIDEO_ID_PATTERN.test(videoId) ? videoId : "";
}

export function getYouTubeEmbedUrl(value) {
  const videoId = getYouTubeVideoId(value);
  return videoId
    ? `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`
    : "";
}

export function getYouTubeThumbnailUrl(value) {
  const videoId = getYouTubeVideoId(value);
  return videoId
    ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
    : "";
}
