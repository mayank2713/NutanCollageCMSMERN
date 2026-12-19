import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  clearUploadEntry,
  listWebsiteSettingsFiles,
  listWebsiteSettingsImages,
  listUploadEntries,
  recordWebsiteSettingsFileUpload,
  recordWebsiteSettingsImageUpload,
} from "./settings.uploads.service.js";

test("Website Settings upload inventory lists direct files and folders only", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "website-settings-"));
  try {
    await fs.writeFile(path.join(directory, "logo.png"), "image");
    await fs.mkdir(path.join(directory, "files"));
    await fs.writeFile(path.join(directory, ".hidden"), "hidden");

    assert.deepEqual(await listUploadEntries(directory), [
      { name: "files", type: "directory" },
      { name: "logo.png", type: "file" },
    ]);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("Website Settings upload clearing removes selected contents but keeps directories", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "website-settings-"));
  try {
    const selected = path.join(directory, "selected");
    await fs.mkdir(selected);
    const nested = path.join(selected, "nested");
    await fs.mkdir(nested);
    await fs.writeFile(path.join(nested, "attachment.pdf"), "file");
    await fs.writeFile(path.join(directory, "keep.txt"), "keep");

    await clearUploadEntry("selected", directory);

    assert.equal((await fs.readdir(selected)).length, 1);
    assert.equal((await fs.readdir(nested)).length, 0);
    assert.equal(await fs.readFile(path.join(directory, "keep.txt"), "utf8"), "keep");
    await assert.rejects(
      clearUploadEntry("..", directory),
      { statusCode: 400, message: "Invalid upload entry." }
    );
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("Website Settings editor image browser lists only supported image files", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "website-settings-"));
  try {
    await fs.writeFile(path.join(directory, "banner.png"), "image");
    await fs.writeFile(path.join(directory, "notes.txt"), "not an image");
    await fs.mkdir(path.join(directory, "nested"));

    assert.deepEqual(await listWebsiteSettingsImages(directory), [
      {
        name: "banner.png",
        url: "/uploads/media/banner.png",
      },
    ]);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("Website Settings image uploads reject invalid image data and remove the rejected file", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "website-settings-"));
  const filePath = path.join(directory, "invalid.png");
  try {
    await fs.writeFile(filePath, "not a PNG");

    await assert.rejects(
      recordWebsiteSettingsImageUpload({
        path: filePath,
        filename: "invalid.png",
      }),
      { statusCode: 415 }
    );
    await assert.rejects(fs.access(filePath), { code: "ENOENT" });
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("Website Settings image uploads retain supported images in the public media directory", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "website-settings-"));
  const filePath = path.join(directory, "banner.png");
  try {
    await fs.writeFile(
      filePath,
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0])
    );

    assert.equal(
      await recordWebsiteSettingsImageUpload({
        path: filePath,
        filename: "banner.png",
      }),
      "/uploads/media/banner.png"
    );
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("Website Settings file browser lists source-supported files only", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "website-settings-"));
  try {
    await fs.writeFile(path.join(directory, "guide.pdf"), "pdf");
    await fs.writeFile(path.join(directory, "script.html"), "unsafe");
    await fs.mkdir(path.join(directory, "nested"));

    assert.deepEqual(await listWebsiteSettingsFiles(directory), [
      {
        name: "guide.pdf",
        url: "/uploads/files/guide.pdf",
      },
    ]);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("Website Settings file upload retains supported files and rejects unsupported extensions", async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "website-settings-"));
  const supportedPath = path.join(directory, "guide.pdf");
  const rejectedPath = path.join(directory, "guide.html");
  try {
    await fs.writeFile(supportedPath, "pdf document");
    await fs.writeFile(rejectedPath, "unsafe");

    assert.equal(
      await recordWebsiteSettingsFileUpload({
        path: supportedPath,
        filename: "guide.pdf",
      }),
      "/uploads/files/guide.pdf"
    );
    await assert.rejects(
      recordWebsiteSettingsFileUpload({
        path: rejectedPath,
        filename: "guide.html",
      }),
      { statusCode: 415 }
    );
    await assert.rejects(fs.access(rejectedPath), { code: "ENOENT" });
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});
