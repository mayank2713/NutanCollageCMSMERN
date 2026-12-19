import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import Admin from "../admin/admin.model.js";
import WebsiteSettings from "./settings.model.js";
import {
  createWebsiteSettings,
  getWebsiteSettings,
  listWebsiteSettings,
  updateWebsiteSettings,
} from "./settings.service.js";

function query(value) {
  return {
    lean: async () => value,
    select() {
      return this;
    },
    sort() {
      return this;
    },
  };
}

test("Website Settings lists the source columns and resolves the editor name", async () => {
  const originalFind = WebsiteSettings.find;
  const originalAdminFind = Admin.find;
  WebsiteSettings.find = () => query([
    { id: 1, last_updated_on: "2026-12-17", edit_by: 7 },
  ]);
  Admin.find = () => query([
    { admin_id: 7, admin_fname: "Admin", admin_lname: "User" },
  ]);

  try {
    const records = await listWebsiteSettings();
    assert.equal(records.length, 1);
    assert.equal(records[0].id, 1);
    assert.equal(records[0].admin_name, "Admin User");
  } finally {
    WebsiteSettings.find = originalFind;
    Admin.find = originalAdminFind;
  }
});

test("Website Settings loads the requested legacy record", async () => {
  const originalFindOne = WebsiteSettings.findOne;
  WebsiteSettings.findOne = (filter) => query({
    id: filter.id,
    website_name: "सरोजिनी नायडू",
    website_name_en: "Sarojini Naidu",
  });
  try {
    const settings = await getWebsiteSettings(1);
    assert.equal(settings.id, 1);
    assert.equal(settings.website_name_en, "Sarojini Naidu");
  } finally {
    WebsiteSettings.findOne = originalFindOne;
  }
});

test("Website Settings rejects invalid IDs without querying the collection", async () => {
  const originalFindOne = WebsiteSettings.findOne;
  WebsiteSettings.findOne = () => {
    throw new Error("Collection should not be queried for an invalid ID.");
  };
  try {
    await assert.rejects(
      getWebsiteSettings("not-an-id"),
      { statusCode: 400, message: "Invalid Website Settings ID." }
    );
  } finally {
    WebsiteSettings.findOne = originalFindOne;
  }
});

test("Website Settings creates the initial record and rejects duplicates", async () => {
  const originalCountDocuments = WebsiteSettings.countDocuments;
  const originalCreate = WebsiteSettings.create;
  let created;
  WebsiteSettings.countDocuments = async () => 0;
  WebsiteSettings.create = async (record) => {
    created = record;
    return record;
  };

  try {
    const result = await createWebsiteSettings(
      { last_updated_on: "17-12-2026" },
      { adminId: 7 }
    );
    assert.equal(result.id, 1);
    assert.equal(result.last_updated_on.toISOString(), "2026-12-17T00:00:00.000Z");
    assert.equal(created.edit_by, 7);

    WebsiteSettings.countDocuments = async () => 1;
    await assert.rejects(
      createWebsiteSettings(
        { last_updated_on: "18-12-2026" },
        { adminId: 7 }
      ),
      {
        statusCode: 409,
        message: "Record already exists. You can only update this record.",
      }
    );
  } finally {
    WebsiteSettings.countDocuments = originalCountDocuments;
    WebsiteSettings.create = originalCreate;
  }
});

test("Website Settings validates the original DD-MM-YYYY date format", async () => {
  const originalCountDocuments = WebsiteSettings.countDocuments;
  WebsiteSettings.countDocuments = async () => 0;
  try {
    await assert.rejects(
      createWebsiteSettings({ last_updated_on: "2026-12-17" }, { adminId: 1 }),
      {
        statusCode: 400,
        message: "Last Updated On should be a valid date (DD-MM-YYYY).",
      }
    );
  } finally {
    WebsiteSettings.countDocuments = originalCountDocuments;
  }
});

test("Website Settings updates the requested record and preserves omitted source fields and uploads", async () => {
  const originalFindOne = WebsiteSettings.findOne;
  const originalUpdateOne = WebsiteSettings.updateOne;
  let updateDocument;
  const current = {
    id: 1,
    website_name: "पुराना नाम",
    website_name_en: "Old Name",
    tag_line_hi: "पुरानी पंक्ति",
    tag_line_en: "Old Tagline",
    tag_line_2_hi: "मध्य प्रदेश सरकार",
    tag_line_2_en: "Government of Madhya Pradesh",
    cin_no: "CIN-1",
    solgan: "Old slogan",
    timer: "2021-09-30T02:10:00.000Z",
    address_hi: "<p>पुराना पता</p>",
    address_en: "<p>Old address</p>",
    logo: "old-logo.png",
    favicon: "old-favicon.png",
  };

  WebsiteSettings.findOne = () => query(current);
  WebsiteSettings.updateOne = async (_filter, update) => {
    updateDocument = update.$set;
    return { matchedCount: 1, modifiedCount: 1 };
  };

  try {
    const settings = await updateWebsiteSettings(
      1,
      {
        website_name: "नया नाम",
        website_name_en: "New Name",
        tag_line_hi: "नई पंक्ति",
        tag_line_en: "New Tagline",
        address_hi:
          '<p>नया पता<img src="/uploads/media/banner.png" onerror="bad()"></p>',
        address_en: "<p onclick=\"bad()\">New address</p>",
        last_updated_on: "17-12-2026",
      },
      {},
      { adminId: 7 }
    );
    assert.equal(settings.id, 1);
    assert.equal(updateDocument.website_name, "नया नाम");
    assert.equal(updateDocument.website_name_en, "New Name");
    assert.equal(updateDocument.logo, "old-logo.png");
    assert.equal(updateDocument.favicon, "old-favicon.png");
    assert.equal(updateDocument.tag_line_2_hi, "मध्य प्रदेश सरकार");
    assert.equal(updateDocument.cin_no, "CIN-1");
    assert.equal(updateDocument.timer, "2021-09-30T02:10:00.000Z");
    assert.equal(updateDocument.last_updated_on.toISOString(), "2026-12-17T00:00:00.000Z");
    assert.equal(updateDocument.edit_by, 7);
    assert.equal(
      updateDocument.address_hi.includes('src="/uploads/media/banner.png"'),
      true
    );
    assert.equal(updateDocument.address_hi.includes("onerror"), false);
    assert.equal(updateDocument.address_en.includes("onclick"), false);
  } finally {
    WebsiteSettings.findOne = originalFindOne;
    WebsiteSettings.updateOne = originalUpdateOne;
  }
});

test("Website Settings rejects missing required descriptions", async () => {
  const originalFindOne = WebsiteSettings.findOne;
  WebsiteSettings.findOne = () => query({
    id: 1,
    address_hi: "<p>Saved Hindi</p>",
    address_en: "<p>Saved English</p>",
  });
  try {
    await assert.rejects(
      updateWebsiteSettings(
        1,
        {
          address_hi: "",
          address_en: "<p>English</p>",
          last_updated_on: "17-12-2026",
        },
        {},
        { adminId: 1 }
      ),
      { statusCode: 400, message: "Address Hindi must contain at least 2 characters." }
    );
  } finally {
    WebsiteSettings.findOne = originalFindOne;
  }
});

test("Website Settings verifies the uploaded file and returns the persisted logo filename", async () => {
  const originalFindOne = WebsiteSettings.findOne;
  const originalUpdateOne = WebsiteSettings.updateOne;
  const uploadDirectory = path.resolve(
    fileURLToPath(new URL("../../../uploads/logo/", import.meta.url))
  );
  const filename = `${randomUUID()}.png`;
  const filePath = path.join(uploadDirectory, filename);
  const current = {
    id: 1,
    address_hi: "<p>Saved Hindi</p>",
    address_en: "<p>Saved English</p>",
    logo: "old-logo.png",
    favicon: "old-favicon.png",
  };
  let record = { ...current };

  await fs.mkdir(uploadDirectory, { recursive: true });
  await fs.writeFile(filePath, "uploaded logo");
  WebsiteSettings.findOne = () => query({ ...record });
  WebsiteSettings.updateOne = async (_filter, update) => {
    record = { ...record, ...update.$set };
    return { matchedCount: 1, modifiedCount: 1 };
  };

  try {
    const saved = await updateWebsiteSettings(
      1,
      {
        address_hi: "<p>Saved Hindi</p>",
        address_en: "<p>Saved English</p>",
        last_updated_on: "18-12-2026",
      },
      {
        logo: { filename, path: filePath },
      },
      { adminId: 7 }
    );

    assert.equal(saved.logo, filename);
    assert.equal(saved.favicon, "old-favicon.png");
    assert.equal(record.logo, filename);
    assert.equal(record.favicon, "old-favicon.png");
    await assert.doesNotReject(fs.access(filePath));
  } finally {
    WebsiteSettings.findOne = originalFindOne;
    WebsiteSettings.updateOne = originalUpdateOne;
    await fs.rm(filePath, { force: true });
  }
});

test("Website Settings updates the footer logo without changing the header logo", async () => {
  const originalFindOne = WebsiteSettings.findOne;
  const originalUpdateOne = WebsiteSettings.updateOne;
  const uploadDirectory = path.resolve(
    fileURLToPath(new URL("../../../uploads/logo/", import.meta.url))
  );
  const filename = `${randomUUID()}.png`;
  const filePath = path.join(uploadDirectory, filename);
  let record = {
    id: 1,
    address_hi: "<p>Saved Hindi</p>",
    address_en: "<p>Saved English</p>",
    logo: "existing-header-logo.png",
    favicon: "existing-footer-logo.png",
  };

  await fs.mkdir(uploadDirectory, { recursive: true });
  await fs.writeFile(filePath, "uploaded footer logo");
  WebsiteSettings.findOne = () => query({ ...record });
  WebsiteSettings.updateOne = async (_filter, update) => {
    record = { ...record, ...update.$set };
    return { matchedCount: 1, modifiedCount: 1 };
  };

  try {
    const saved = await updateWebsiteSettings(
      1,
      {
        address_hi: "<p>Saved Hindi</p>",
        address_en: "<p>Saved English</p>",
        last_updated_on: "18-12-2026",
      },
      {
        favicon: { filename, path: filePath },
      },
      { adminId: 7 }
    );

    assert.equal(saved.favicon, filename);
    assert.equal(saved.logo, "existing-header-logo.png");
    assert.equal(record.favicon, filename);
    assert.equal(record.logo, "existing-header-logo.png");
    await assert.doesNotReject(fs.access(filePath));
  } finally {
    WebsiteSettings.findOne = originalFindOne;
    WebsiteSettings.updateOne = originalUpdateOne;
    await fs.rm(filePath, { force: true });
  }
});

test("Website Settings does not persist a logo path when the uploaded file is missing", async () => {
  const originalFindOne = WebsiteSettings.findOne;
  const originalUpdateOne = WebsiteSettings.updateOne;
  const originalConsoleError = console.error;
  let updateCalled = false;
  let loggedError;
  console.error = (...args) => {
    loggedError = args;
  };
  WebsiteSettings.findOne = () => query({
    id: 1,
    address_hi: "<p>Saved Hindi</p>",
    address_en: "<p>Saved English</p>",
    logo: "old-logo.png",
  });
  WebsiteSettings.updateOne = async () => {
    updateCalled = true;
    return { matchedCount: 1 };
  };

  try {
    await assert.rejects(
      updateWebsiteSettings(
        1,
        {
          address_hi: "<p>Saved Hindi</p>",
          address_en: "<p>Saved English</p>",
          last_updated_on: "18-12-2026",
        },
        {
          logo: {
            filename: "missing-logo.png",
            path: path.resolve(
              fileURLToPath(new URL("../../../uploads/logo/missing-logo.png", import.meta.url))
            ),
          },
        },
        { adminId: 7 }
      ),
      { statusCode: 500, message: "The uploaded logo file could not be verified." }
    );
    assert.equal(updateCalled, false);
    assert.match(loggedError[0], /could not be verified/);
    assert.equal(loggedError[1].code, "ENOENT");
  } finally {
    WebsiteSettings.findOne = originalFindOne;
    WebsiteSettings.updateOne = originalUpdateOne;
    console.error = originalConsoleError;
  }
});
