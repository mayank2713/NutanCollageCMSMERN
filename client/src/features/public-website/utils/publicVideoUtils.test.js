import test from "node:test";
import assert from "node:assert/strict";
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  getYouTubeVideoId,
} from "./publicVideoUtils.js";

test("extracts IDs from supported YouTube URLs", () => {
  for (const url of [
    "https://www.youtube.com/watch?v=abcdefghijk",
    "https://youtu.be/abcdefghijk",
    "https://www.youtube.com/embed/abcdefghijk",
    "https://m.youtube.com/shorts/abcdefghijk",
    "https://www.youtube-nocookie.com/embed/abcdefghijk",
  ]) {
    assert.equal(getYouTubeVideoId(url), "abcdefghijk");
  }
});

test("rejects malformed IDs, unsafe protocols, and non-YouTube hosts", () => {
  for (const url of [
    "https://www.youtube.com/embed/xyz",
    "https://youtube.com.evil.example/embed/abcdefghijk",
    "https://evil.example/watch?v=abcdefghijk",
    "javascript:alert(1)",
    "https://user:pass@youtube.com/embed/abcdefghijk",
  ]) {
    assert.equal(getYouTubeVideoId(url), "");
    assert.equal(getYouTubeEmbedUrl(url), "");
    assert.equal(getYouTubeThumbnailUrl(url), "");
  }
});

test("builds privacy-enhanced embed and thumbnail URLs only for valid IDs", () => {
  const url = "https://www.youtube.com/watch?v=abcdefghijk";
  assert.equal(
    getYouTubeEmbedUrl(url),
    "https://www.youtube-nocookie.com/embed/abcdefghijk?rel=0"
  );
  assert.equal(
    getYouTubeThumbnailUrl(url),
    "https://img.youtube.com/vi/abcdefghijk/hqdefault.jpg"
  );
});
