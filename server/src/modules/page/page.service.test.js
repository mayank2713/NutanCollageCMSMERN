import test from "node:test";
import assert from "node:assert/strict";
import Page from "./page.model.js";
import {
  getDefaultPublicPage,
  normalizeSlug,
  sanitizePageHtml,
} from "./page.service.js";

test("page slugs follow the legacy URL normalization rules", () => {
  assert.equal(normalizeSlug(" About_Us & Policy "), "about-us-policy");
});

test("public page HTML keeps editor content but strips active content", () => {
  const html = sanitizePageHtml(
    '<h2 style="text-align: center">About</h2><p onclick="alert(1)">Text</p><script>alert(1)</script><a href="javascript:alert(1)">unsafe</a><img src="/uploads/pages/image.png" onerror="alert(1)">'
  );
  assert.match(html, /<h2 style="text-align:center">About<\/h2>/);
  assert.match(html, /<p>Text<\/p>/);
  assert.match(html, /<img src="\/uploads\/pages\/image\.png"/);
  assert.doesNotMatch(html, /script|onclick|onerror|javascript:/i);
});

test("public page HTML permits trusted embedded content only", () => {
  const html = sanitizePageHtml(
    '<iframe src="https://www.google.com/maps/embed?pb=map" title="Map"></iframe><iframe src="https://example.com/embed"></iframe>'
  );
  assert.match(html, /https:\/\/www\.google\.com\/maps\/embed/);
  assert.doesNotMatch(html, /example\.com/);
});

test("default public page lookup selects only the published, non-deleted default", async () => {
  const originalFindOne = Page.findOne;
  let filter;
  Page.findOne = (query) => {
    filter = query;
    return {
      lean: async () => ({
        is_default: 1,
        page_status: 1,
        is_delete: 0,
        page_description_en: '<p onclick="bad()">Home content</p>',
        page_description_hi: "<p>मुखपृष्ठ</p>",
      }),
    };
  };

  try {
    const page = await getDefaultPublicPage();
    assert.deepEqual(filter, {
      is_default: 1,
      page_status: 1,
      is_delete: 0,
    });
    assert.equal(page.page_description_en, "<p>Home content</p>");
    assert.equal(page.page_description_hi, "<p>मुखपृष्ठ</p>");
  } finally {
    Page.findOne = originalFindOne;
  }
});

test("default public page lookup gracefully reports no eligible default", async () => {
  const originalFindOne = Page.findOne;
  Page.findOne = () => ({ lean: async () => null });

  try {
    await assert.rejects(
      getDefaultPublicPage(),
      (error) =>
        error.statusCode === 404 &&
        error.message === "No published default page is available."
    );
  } finally {
    Page.findOne = originalFindOne;
  }
});
