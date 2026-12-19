import test from "node:test";
import assert from "node:assert/strict";
import {
  FrontPublicContact,
  FrontPublicContactCategory,
  FrontPublicContactDesignation,
  FrontPublicLocation,
  FrontPublicAdmitCard,
  FrontPublicStudent,
  FrontPublicTimetable,
  FrontPublicSyllabus,
  FrontPublicResults,
  FrontPublicAcademic,
  FrontPublicModelpapers,
  FrontPublicRulesActs,
  FrontPublicRulesActsCategory,
  FrontPublicReports,
  FrontPublicReportsCategory,
  FrontPublicCircular,
  FrontPublicCircularCategory,
  FrontPublicCircularSection,
  FrontPublicDownloads,
  FrontPublicPhotoCategory,
  FrontPublicVideo,
  FrontPublicVideoCategory,
  FrontGallery,
  FrontEvent,
  FrontNotice,
  FrontMessage,
  FrontPublicWhatsNew,
  FrontPublicImportantLink,
  FrontPublicImportantWebsite,
  FrontPublicUserManual,
  FrontPublicTender,
  FrontDepartment,
  FrontPublicFeedback,
} from "./frontMenuLookup.model.js";
import Counter from "../menu/counter.model.js";
import {
  createPublicFeedback,
  getPublicModuleContent,
  getPublicModuleRecord,
  sanitizeSocialLinks,
} from "./frontMenu.service.js";

function query(value) {
  return {
    sort() { return this; },
    select() { return this; },
    lean: async () => value,
  };
}

test("public contact directory includes legacy string-valued designation status", async () => {
  const originals = {
    contacts: FrontPublicContact.find,
    categories: FrontPublicContactCategory.find,
    designations: FrontPublicContactDesignation.find,
    locations: FrontPublicLocation.find,
  };
  const filters = {};

  FrontPublicContact.find = (filter) => {
    filters.contacts = filter;
    return query([{
      id: 1,
      cat_id: 10,
      d_id: 15,
      location: 1,
      title_en: "ABC",
      title_hi: "एबीसी",
      phone_number: "1234567890",
      res_phone_number: "Bhopal",
    }]);
  };
  FrontPublicContactCategory.find = (filter) => {
    filters.categories = filter;
    return query([
      { cat_id: 10, category_en: "Category", category_hi: "श्रेणी" },
    ]);
  };
  FrontPublicContactDesignation.find = (filter) => {
    filters.designations = filter;
    return query([
      {
        d_id: 15,
        cat_id: 10,
        designation_en: "Designation",
        designation_hi: "पद",
        status: "1",
        is_delete: 0,
      },
    ]);
  };
  FrontPublicLocation.find = (filter) => {
    filters.locations = filter;
    return query([
      { id: 1, location_name_en: "Bhopal", location_name_hi: "भोपाल" },
    ]);
  };

  try {
    const result = await getPublicModuleContent("whoswho");
    assert.deepEqual(filters.contacts, { status: 1, is_delete: 0 });
    assert.deepEqual(filters.categories, { cat_status: 1, is_delete: 0 });
    assert.deepEqual(filters.designations.status, { $in: [1, "1"] });
    assert.deepEqual(filters.locations, { status: 1, is_delete: 0 });
    assert.equal(result.records[0].title_hi, "एबीसी");
    assert.equal(result.records[0].phone_number, "1234567890");
    assert.equal(result.records[0].res_phone_number, "Bhopal");
    assert.equal(result.records[0].designation.designation_en, "Designation");
    assert.equal(result.records[0].category.category_en, "Category");
    assert.equal(result.records[0].location_detail.location_name_en, "Bhopal");
  } finally {
    FrontPublicContact.find = originals.contacts;
    FrontPublicContactCategory.find = originals.categories;
    FrontPublicContactDesignation.find = originals.designations;
    FrontPublicLocation.find = originals.locations;
  }
});

test("public Social Links retain only safe HTTP(S) URLs", () => {
  const result = sanitizeSocialLinks([
    { id: 1, name: "Facebook", link: "https://facebook.com" },
    { id: 2, name: "Unsafe", link: "javascript:alert(1)" },
    { id: 3, name: "Empty", link: "" },
  ]);

  assert.deepEqual(result.map((record) => record.id), [1]);
  assert.equal(result[0].link, "https://facebook.com");
});

test("Batch 9 tender public listing separates current and archived published records", async () => {
  const originalFind = FrontPublicTender.find;
  const filters = [];
  FrontPublicTender.find = (filter) => {
    filters.push(filter);
    return query([{ id: filters.length, title_en: `Tender ${filters.length}` }]);
  };

  try {
    const result = await getPublicModuleContent("tender");
    assert.equal(result.records[0].id, 1);
    assert.equal(result.archivedRecords[0].id, 2);
    assert.ok(filters[0].archive_exp_date.$gte instanceof Date);
    assert.ok(filters[1].archive_exp_date.$lt instanceof Date);
    assert.ok(filters[0].publishdateext.$lt instanceof Date);
    assert.ok(filters[1].publishdateext.$lt instanceof Date);
  } finally {
    FrontPublicTender.find = originalFind;
  }
});

test("Batch 9 public feedback validates input and stores a sanitized record", async () => {
  const originals = {
    findOne: FrontPublicFeedback.findOne,
    create: FrontPublicFeedback.create,
    counterUpdate: Counter.findOneAndUpdate,
  };
  let created;

  FrontPublicFeedback.findOne = () => query(null);
  FrontPublicFeedback.create = async (document) => {
    created = document;
    return document;
  };
  Counter.findOneAndUpdate = (_filter, update) =>
    update.$max
      ? Promise.resolve({})
      : query({ sequence_value: 1 });

  try {
    const result = await createPublicFeedback({
      name: "student name",
      email: "STUDENT@EXAMPLE.COM",
      mobile: "1234567890",
      subject: "College feedback",
      message: "<script>alert(1)</script><strong>Useful site</strong>",
      captcha: "unused",
    });

    test("Batch 9 department details retain publication and archive filters", async () => {
      const originalFindOne = FrontDepartment.findOne;
      let filter;
      FrontDepartment.findOne = (value) => {
        filter = value;
        return query({ id: 3, title_en: "Faculty of Science" });
      };

      try {
        const record = await getPublicModuleRecord("explore-departments", "3");
        assert.deepEqual(filter, {
          id: 3,
          status: 1,
          is_delete: 0,
          is_archive: 0,
        });
        assert.equal(record.title_en, "Faculty of Science");
      } finally {
        FrontDepartment.findOne = originalFindOne;
      }
    });
    assert.equal(result.feedback_id, 1);
    assert.equal(created.feedback_name, "Student Name");
    assert.equal(created.feedback_email, "student@example.com");
    assert.equal(created.feedback_message, "<strong>Useful site</strong>");
    assert.equal(created.feedback_status, 1);

    await assert.rejects(
      createPublicFeedback({
        name: "Student",
        email: "student@example.com",
        mobile: "123",
        subject: "Feedback",
        message: "Message",
      }),
      /exactly 10 digits/
    );
  } finally {
    FrontPublicFeedback.findOne = originals.findOne;
    FrontPublicFeedback.create = originals.create;
    Counter.findOneAndUpdate = originals.counterUpdate;
  }
});

test("Batch 8 public modules exclude unpublished records and sanitize external URLs", async () => {
  const originals = {
    messages: FrontMessage.find,
    links: FrontPublicImportantLink.find,
    websites: FrontPublicImportantWebsite.find,
    manuals: FrontPublicUserManual.find,
  };
  const filters = {};
  FrontMessage.find = (filter) => {
    filters.messages = filter;
    return query([{ id: 1, title_en: "Published", status: 1 }]);
  };
  FrontPublicImportantLink.find = (filter) => {
    filters.links = filter;
    return query([
      { id: 1, url: "javascript:alert(1)" },
      { id: 2, url: "contact" },
    ]);
  };
  FrontPublicImportantWebsite.find = (filter) => {
    filters.websites = filter;
    return query([{ id: 1, url: "//unsafe.example" }]);
  };
  FrontPublicUserManual.find = (filter) => {
    filters.manuals = filter;
    return query([{ id: 1, type: 2, attachment: "guide.pdf", status: 1 }]);
  };

  try {
    const [messages, links, websites, manuals] = await Promise.all([
      getPublicModuleContent("message-board"),
      getPublicModuleContent("important-links"),
      getPublicModuleContent("importantwebsites"),
      getPublicModuleContent("user-manual"),
    ]);
    assert.deepEqual(filters.messages, { status: 1, is_delete: 0 });
    assert.deepEqual(filters.links, { status: 1, is_delete: 0 });
    assert.deepEqual(filters.websites, { status: 1, is_delete: 0 });
    assert.deepEqual(filters.manuals, { status: 1 });
    assert.equal(messages.records.length, 1);
    assert.equal(links.records[0].url, "");
    assert.equal(links.records[1].url, "contact");
    assert.equal(websites.records[0].url, "");
    assert.equal(manuals.records[0].attachment, "guide.pdf");
  } finally {
    FrontMessage.find = originals.messages;
    FrontPublicImportantLink.find = originals.links;
    FrontPublicImportantWebsite.find = originals.websites;
    FrontPublicUserManual.find = originals.manuals;
  }
});

test("public What's New details only expose published, non-archived records", async () => {
  const originalFindOne = FrontPublicWhatsNew.findOne;
  let filter;
  FrontPublicWhatsNew.findOne = (queryFilter) => {
    filter = queryFilter;
    return query({ id: 12, status: 1, is_delete: 0, is_archive: 0 });
  };

  try {
    const record = await getPublicModuleRecord("whats-new", "12");
    assert.deepEqual(filter, {
      id: 12,
      status: 1,
      is_delete: 0,
      is_archive: 0,
    });
    assert.equal(record.id, 12);
  } finally {
    FrontPublicWhatsNew.findOne = originalFindOne;
  }
});

test("public notices are separated by publication and archive dates", async () => {
  const originalFind = FrontNotice.find;
  const filters = [];
  FrontNotice.find = (filter) => {
    filters.push(filter);
    return {
      sort() { return this; },
      lean: async () => [],
    };
  };

  try {
    const result = await getPublicModuleContent("notice-board");
    assert.deepEqual(result, { records: [], archivedRecords: [] });
    assert.equal(filters.length, 2);
    for (const filter of filters) {
      assert.equal(filter.status, 1);
      assert.equal(filter.is_delete, 0);
      assert.ok(filter.publish_date.$lt instanceof Date);
    }
    assert.ok(filters[0].publish_date.$lt instanceof Date);
    assert.ok(filters[0].archive_exp_date.$gte instanceof Date);
    assert.ok(filters[1].archive_exp_date.$lt instanceof Date);
  } finally {
    FrontNotice.find = originalFind;
  }
});

test("public events separate current and expired archive records", async () => {
  const originalFind = FrontEvent.find;
  const filters = [];
  FrontEvent.find = (filter) => {
    filters.push(filter);
    return query([]);
  };

  try {
    const result = await getPublicModuleContent("events");
    assert.deepEqual(result, { records: [], archivedRecords: [] });
    assert.equal(filters.length, 2);
    assert.deepEqual(filters[0], {
      status: 1,
      is_delete: 0,
      is_archive: 0,
    });
    assert.equal(filters[1].status, 1);
    assert.equal(filters[1].is_delete, 0);
    assert.ok(filters[1].archive_exp_date.$lt instanceof Date);
  } finally {
    FrontEvent.find = originalFind;
  }
});

test("public Acts and Rules include only published records with active category labels", async () => {
  const originals = {
    records: FrontPublicRulesActs.find,
    categories: FrontPublicRulesActsCategory.find,
  };
  const filters = {};
  FrontPublicRulesActs.find = (filter) => {
    filters.records = filter;
    return query([{
      id: 8,
      cat_id: 2,
      title_en: "Act",
      status: 1,
      is_delete: 0,
    }]);
  };
  FrontPublicRulesActsCategory.find = (filter) => {
    filters.categories = filter;
    return query([{ cat_id: 2, cat_title_en: "Category", cat_title_hi: "श्रेणी" }]);
  };

  try {
    const result = await getPublicModuleContent("acts");
    assert.equal(filters.records.status, 1);
    assert.equal(filters.records.is_delete, 0);
    assert.ok(filters.records.publishdateext.$lt instanceof Date);
    assert.deepEqual(filters.categories, { cat_status: 1, is_delete: 0 });
    assert.equal(result.records[0].category.cat_title_en, "Category");
    assert.deepEqual(result.categories[0], {
      cat_id: 2,
      cat_title_en: "Category",
      cat_title_hi: "श्रेणी",
    });
  } finally {
    FrontPublicRulesActs.find = originals.records;
    FrontPublicRulesActsCategory.find = originals.categories;
  }
});

test("public Admit Cards separate non-expired and archived published records", async () => {
  const originalFind = FrontPublicAdmitCard.find;
  const filters = [];
  FrontPublicAdmitCard.find = (filter) => {
    filters.push(filter);
    return query([]);
  };

  try {
    const result = await getPublicModuleContent("admitcard");
    assert.deepEqual(result, { records: [], archivedRecords: [] });
    assert.equal(filters.length, 2);
    for (const filter of filters) {
      assert.equal(filter.status, 1);
      assert.equal(filter.is_delete, 0);
      assert.ok(filter.archive_exp_date.$gte instanceof Date ||
        filter.archive_exp_date.$lt instanceof Date);
    }
    assert.ok(filters[0].archive_exp_date.$gte instanceof Date);
    assert.ok(filters[1].archive_exp_date.$lt instanceof Date);
  } finally {
    FrontPublicAdmitCard.find = originalFind;
  }
});

test("public Reports retain published entries while Circulars and Downloads split archives", async () => {
  const originals = {
    reports: FrontPublicReports.find,
    reportCategories: FrontPublicReportsCategory.find,
    circulars: FrontPublicCircular.find,
    circularCategories: FrontPublicCircularCategory.find,
    circularSections: FrontPublicCircularSection.find,
    downloads: FrontPublicDownloads.find,
  };
  const future = new Date("2999-12-31T00:00:00.000Z");
  const past = new Date("2000-01-01T00:00:00.000Z");
  const items = (prefix) => [
    {
      id: 1,
      cat_id: 1,
      title_en: `${prefix} current`,
      archive_exp_date: future,
      ...(prefix === "Report" ? { attachment: "SOW_MP_TOURISM_V1_07.pdf" } : {}),
      ...(prefix === "Download" ? { attachment: "sample_admission_form.pdf" } : {}),
    },
    {
      id: 2,
      cat_id: 1,
      title_en: `${prefix} archived`,
      archive_exp_date: past,
      ...(prefix === "Download" ? { attachment: "library_form_2025.pdf" } : {}),
    },
  ];
  FrontPublicReports.find = (filter) => {
    assert.equal(filter.status, 1);
    assert.equal(filter.is_delete, 0);
    assert.ok(filter.publishdateext.$lt instanceof Date);
    return query(items("Report"));
  };
  FrontPublicReportsCategory.find = (filter) => {
    assert.deepEqual(filter, { cat_status: 1, is_delete: 0 });
    return query([{ cat_id: 1, cat_title_en: "Annual", cat_title_hi: "वार्षिक" }]);
  };
  FrontPublicCircular.find = (filter) => {
    assert.equal(filter.status, 1);
    assert.equal(filter.is_delete, 0);
    assert.ok(filter.publishdateext.$lt instanceof Date);
    return query(items("Circular"));
  };
  FrontPublicCircularCategory.find = () =>
    query([{ cat_id: 1, cat_title_en: "Orders", cat_title_hi: "आदेश" }]);
  FrontPublicCircularSection.find = () => query([]);
  FrontPublicDownloads.find = (filter) => ({
    sort() { return this; },
    lean: async () => filter.archive_exp_date.$gte ? items("Download").slice(0, 1) : items("Download").slice(1),
  });

  try {
    const reports = await getPublicModuleContent("reports");
    const circulars = await getPublicModuleContent("circular");
    const downloads = await getPublicModuleContent("downloads");

    assert.equal(reports.records[0].title_en, "Report current");
    assert.equal(reports.records.length, 2);
    assert.equal(reports.records[0].category.cat_title_en, "Annual");
    assert.equal(reports.records[0].attachment_available, true);
    assert.equal(circulars.records[0].title_en, "Circular current");
    assert.equal(circulars.archivedRecords[0].title_en, "Circular archived");
    assert.equal(circulars.records[0].category.cat_title_en, "Orders");
    assert.equal(downloads.records[0].title_en, "Download current");
    assert.equal(downloads.records[0].attachment_available, false);
    assert.equal(downloads.archivedRecords[0].title_en, "Download archived");
    assert.equal(downloads.archivedRecords[0].attachment_available, false);
  } finally {
    FrontPublicReports.find = originals.reports;
    FrontPublicReportsCategory.find = originals.reportCategories;
    FrontPublicCircular.find = originals.circulars;
    FrontPublicCircularCategory.find = originals.circularCategories;
    FrontPublicCircularSection.find = originals.circularSections;
    FrontPublicDownloads.find = originals.downloads;
  }
});

test("Student Corner and its sibling resources return separate current and archive records", async () => {
  const modules = [
    ["student", FrontPublicStudent],
    ["timetable", FrontPublicTimetable],
    ["syllabus", FrontPublicSyllabus],
    ["results", FrontPublicResults],
  ];
  const originals = modules.map(([, model]) => model.find);

  try {
    for (const [slug, model] of modules) {
      const filters = [];
      model.find = (filter) => {
        filters.push(filter);
        const row = filter.archive_exp_date.$gte
          ? { id: 1, title_en: `${slug} current` }
          : { id: 2, title_en: `${slug} archived` };
        return query([row]);
      };

      const result = await getPublicModuleContent(slug);
      assert.equal(result.records[0].title_en, `${slug} current`);
      assert.equal(result.archivedRecords[0].title_en, `${slug} archived`);
      assert.equal(filters.length, 2);
      assert.ok(filters[0].archive_exp_date.$gte instanceof Date);
      assert.ok(filters[1].archive_exp_date.$lt instanceof Date);
      assert.equal(filters[0].status, 1);
      assert.equal(filters[1].is_delete, 0);
    }
  } finally {
    modules.forEach(([, model], index) => {
      model.find = originals[index];
    });
  }
});

test("Academic and Model Papers return separate current and archive records", async () => {
  const modules = [
    ["academic", FrontPublicAcademic],
    ["modelpapers", FrontPublicModelpapers],
  ];
  const originals = modules.map(([, model]) => model.find);

  try {
    for (const [slug, model] of modules) {
      const filters = [];
      model.find = (filter) => {
        filters.push(filter);
        const row = filter.archive_exp_date.$gte
          ? { id: 1, title_en: `${slug} current` }
          : { id: 2, title_en: `${slug} archived` };
        return query([row]);
      };

      const result = await getPublicModuleContent(slug);
      assert.equal(result.records[0].title_en, `${slug} current`);
      assert.equal(result.archivedRecords[0].title_en, `${slug} archived`);
      assert.equal(filters.length, 2);
      assert.equal(filters[0].status, 1);
      assert.equal(filters[0].is_delete, 0);
      assert.ok(filters[0].archive_exp_date.$gte instanceof Date);
      assert.ok(filters[1].archive_exp_date.$lt instanceof Date);
    }
  } finally {
    modules.forEach(([, model], index) => {
      model.find = originals[index];
    });
  }
});

test("public Video Gallery returns active records and category video counts", async () => {
  const originals = {
    records: FrontPublicVideo.find,
    categories: FrontPublicVideoCategory.find,
  };
  const filters = {};
  FrontPublicVideo.find = (filter) => {
    filters.records = filter;
    return query([
      { id: 9, cat_id: 4, title_en: "Video one" },
      { id: 8, cat_id: 4, title_en: "Video two" },
      { id: 7, cat_id: 5, title_en: "Video three" },
    ]);
  };
  FrontPublicVideoCategory.find = (filter) => {
    filters.categories = filter;
    return query([
      { cat_id: 4, cat_title_en: "Category one" },
      { cat_id: 5, cat_title_en: "Category two" },
    ]);
  };

  try {
    const result = await getPublicModuleContent("video");
    assert.deepEqual(filters.records, { status: 1, is_delete: 0 });
    assert.deepEqual(filters.categories, { cat_status: 1, is_delete: 0 });
    assert.equal(result.records.length, 3);
    assert.equal(result.categories[0].total_videos, 2);
    assert.equal(result.categories[1].total_videos, 1);
  } finally {
    FrontPublicVideo.find = originals.records;
    FrontPublicVideoCategory.find = originals.categories;
  }
});

test("public Photo Gallery filters through existing categories and enriches image records", async () => {
  const originals = {
    records: FrontGallery.find,
    categories: FrontPublicPhotoCategory.find,
  };
  FrontGallery.find = (filter) => {
    assert.deepEqual(filter, { status: 1, is_delete: 0 });
    return query([{
      id: 41,
      cat_id: 5,
      title_en: "Gallery image",
      attachment: "gallery-image.jpg",
    }]);
  };
  FrontPublicPhotoCategory.find = (filter) => {
    assert.deepEqual(filter, { cat_status: 1, is_delete: 0 });
    return query([{
      cat_id: 5,
      cat_title_en: "General",
      cat_title_hi: "सामान्य",
    }]);
  };

  try {
    const result = await getPublicModuleContent("photo-gallery");
    assert.equal(result.records[0].category.cat_id, 5);
    assert.equal(result.records[0].category.cat_title_en, "General");
    assert.equal(result.categories[0].cat_id, 5);
  } finally {
    FrontGallery.find = originals.records;
    FrontPublicPhotoCategory.find = originals.categories;
  }
});

test("public Message Board accepts legacy IDs but keeps publication filters and config errors", async () => {
  const envNames = [
    "LEGACY_MESSAGE_ID_ENCRYPT_METHOD",
    "LEGACY_MESSAGE_ID_SECRET_KEY",
    "LEGACY_MESSAGE_ID_SECRET_IV",
  ];
  const originalEnv = Object.fromEntries(
    envNames.map((name) => [name, process.env[name]])
  );
  const originalFindOne = FrontMessage.findOne;
  let capturedFilter;

  try {
    envNames.forEach((name) => delete process.env[name]);
    await assert.rejects(
      getPublicModuleRecord("message-board", "R2piZ29VZ3J0M01mcjN6TG9zUDZhQT09"),
      (error) => error.statusCode === 503
    );

    process.env.LEGACY_MESSAGE_ID_ENCRYPT_METHOD = "AES-256-CBC";
    process.env.LEGACY_MESSAGE_ID_SECRET_KEY = "test-secret";
    process.env.LEGACY_MESSAGE_ID_SECRET_IV = "test-iv";
    FrontMessage.findOne = (filter) => {
      capturedFilter = filter;
      return query({
        id: 8,
        status: 1,
        is_delete: 0,
        message_en: "<p>Public message</p>",
      });
    };

    const record = await getPublicModuleRecord(
      "message-board",
      "R2piZ29VZ3J0M01mcjN6TG9zUDZhQT09"
    );
    assert.deepEqual(capturedFilter, { id: 8, status: 1, is_delete: 0 });
    assert.equal(record.message_en, "<p>Public message</p>");
  } finally {
    FrontMessage.findOne = originalFindOne;
    envNames.forEach((name, index) => {
      if (originalEnv[name] === undefined) delete process.env[name];
      else process.env[name] = originalEnv[name];
    });
  }
});
