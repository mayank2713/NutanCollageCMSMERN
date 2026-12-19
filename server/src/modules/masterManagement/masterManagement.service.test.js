import test from "node:test";
import assert from "node:assert/strict";
import {
  FrontPublicContact,
  FrontPublicContactCategory,
  FrontPublicContactDesignation,
  FrontPublicLocation,
} from "../frontMenu/frontMenuLookup.model.js";
import Counter from "../menu/counter.model.js";
import PortalMaintenance from "./portalMaintenance.model.js";
import MasterDesignation from "../adminMapping/designation.model.js";
import Role from "../role/role.model.js";
import {
  createMasterRecord,
  createPortalMaintenanceEntry,
  deleteMasterRecord,
  getPortalMaintenance,
  listMasterRecords,
  restoreMasterRecord,
  updateMasterRecord,
} from "./masterManagement.service.js";

test("maintenance model maps the complete SQL row without auto-creating indexes", () => {
  assert.equal(PortalMaintenance.collection.name, "m_portal_maintenance");
  assert.equal(PortalMaintenance.schema.path("id").instance, "Number");
  assert.equal(PortalMaintenance.schema.path("maintenance_status").instance, "Number");
  assert.equal(PortalMaintenance.schema.path("remarks").instance, "String");
  assert.equal(PortalMaintenance.schema.path("created_date").instance, "String");
  assert.equal(PortalMaintenance.schema.path("created_by").instance, "Number");
  assert.equal(PortalMaintenance.schema.path("updated_date").instance, "String");
  assert.equal(PortalMaintenance.schema.path("updated_by").instance, "Number");
  assert.equal(PortalMaintenance.schema.options.autoCreate, false);
  assert.equal(PortalMaintenance.schema.options.autoIndex, false);
});

function query(value) {
  return {
    sort() { return this; },
    select() { return this; },
    skip() { return this; },
    limit() { return this; },
    lean: async () => value,
  };
}

test("location validation preserves the original 100-character controller limit", async () => {
  await assert.rejects(
    createMasterRecord(
      "locations",
      {
        location_name_hi: "x".repeat(101),
        location_name_en: "Location",
      },
      { adminId: 7, roleId: 3 }
    ),
    /2 to 100 characters/
  );
});

test("location deletion is blocked by contacts using the location ID", async () => {
  const originalFindOne = FrontPublicLocation.findOne;
  const originalContactCount = FrontPublicContact.countDocuments;
  const originalUpdate = FrontPublicLocation.updateOne;
  let updateAttempted = false;

  FrontPublicLocation.findOne = () => query({ id: 1, is_delete: 0 });
  FrontPublicContact.countDocuments = async (filter) =>
    filter.location === 1 ? 1 : 0;
  FrontPublicLocation.updateOne = async () => {
    updateAttempted = true;
    return { modifiedCount: 1 };
  };

  try {
    await assert.rejects(
      deleteMasterRecord("locations", 1, { adminId: 2 }),
      (error) => error.statusCode === 409 && /used by contact records/.test(error.message)
    );
    assert.equal(updateAttempted, false);
  } finally {
    FrontPublicLocation.findOne = originalFindOne;
    FrontPublicContact.countDocuments = originalContactCount;
    FrontPublicLocation.updateOne = originalUpdate;
  }
});

test("category deletion is blocked while any designation references it", async () => {
  const originalCategoryFind = FrontPublicContactCategory.findOne;
  const originalDesignationCount = FrontPublicContactDesignation.countDocuments;
  const originalContactCount = FrontPublicContact.countDocuments;

  FrontPublicContactCategory.findOne = () => query({ cat_id: 10, is_delete: 0 });
  FrontPublicContactDesignation.countDocuments = async (filter) =>
    filter.cat_id === 10 ? 1 : 0;
  FrontPublicContact.countDocuments = async () => 0;

  try {
    await assert.rejects(
      deleteMasterRecord("contact-categories", 10, { adminId: 1 }),
      (error) => error.statusCode === 409 && /designations/.test(error.message)
    );
  } finally {
    FrontPublicContactCategory.findOne = originalCategoryFind;
    FrontPublicContactDesignation.countDocuments = originalDesignationCount;
    FrontPublicContact.countDocuments = originalContactCount;
  }
});

test("contact category names reject case-insensitive duplicates", async () => {
  const originalFindOne = FrontPublicContactCategory.findOne;
  FrontPublicContactCategory.findOne = () =>
    query({ cat_id: 10 });

  try {
    await assert.rejects(
      createMasterRecord(
        "contact-categories",
        { category_hi: "श्रेणी", category_en: "Category" },
        { adminId: 1, roleId: 1 }
      ),
      (error) => error.statusCode === 409 && /already in use/.test(error.message)
    );
  } finally {
    FrontPublicContactCategory.findOne = originalFindOne;
  }
});

test("designation list supplies only active categories for its dynamic selector", async () => {
  const originalDesignationFind = FrontPublicContactDesignation.find;
  const originalCategoryFind = FrontPublicContactCategory.find;
  FrontPublicContactDesignation.find = () =>
    query([{ d_id: 15, cat_id: 10, designation_en: "Role", designation_hi: "पद" }]);
  FrontPublicContactCategory.find = (filter) =>
    query(
      filter.cat_status === 1 && filter.is_delete === 0
        ? [{ cat_id: 10, category_en: "Active", category_hi: "सक्रिय" }]
        : [{ cat_id: 10, category_en: "Active", category_hi: "सक्रिय" }]
    );

  try {
    const result = await listMasterRecords("contact-designations", {
      adminId: 1,
      roleId: 1,
    });
    assert.deepEqual(result.categories.map((category) => category.cat_id), [10]);
    assert.equal(result.records[0].category_en, "Active");
  } finally {
    FrontPublicContactDesignation.find = originalDesignationFind;
    FrontPublicContactCategory.find = originalCategoryFind;
  }
});

test("location recycle restores by its original id and republishes it", async () => {
  const originalFindOne = FrontPublicLocation.findOne;
  const originalUpdate = FrontPublicLocation.findOneAndUpdate;
  let updateFilter;
  let updateDocument;

  FrontPublicLocation.findOne = (filter) =>
    query(filter.id === 8 && filter.is_delete === 1
      ? { id: 8, is_delete: 1, status: 0 }
      : null);
  FrontPublicLocation.findOneAndUpdate = (filter, update) => {
    updateFilter = filter;
    updateDocument = update;
    return query({ id: 8, is_delete: 0, status: 1 });
  };

  try {
    const restored = await restoreMasterRecord(
      "locations",
      8,
      { adminId: 1 }
    );
    assert.deepEqual(updateFilter, { id: 8, is_delete: 1 });
    assert.equal(updateDocument.$set.status, 1);
    assert.equal(restored.id, 8);
  } finally {
    FrontPublicLocation.findOne = originalFindOne;
    FrontPublicLocation.findOneAndUpdate = originalUpdate;
  }
});

test("designation updates preserve the legacy string status representation", async () => {
  const originalDesignationFindOne = FrontPublicContactDesignation.findOne;
  const originalDesignationUpdate = FrontPublicContactDesignation.findOneAndUpdate;
  const originalCategoryFindOne = FrontPublicContactCategory.findOne;
  let updateDocument;

  FrontPublicContactDesignation.findOne = () =>
    query({
      d_id: 15,
      cat_id: 10,
      designation_hi: "पद",
      designation_en: "Role",
      status: "0",
      is_delete: 0,
    });
  FrontPublicContactDesignation.findOneAndUpdate = (_filter, update) => {
    updateDocument = update;
    return query({ d_id: 15, ...update.$set });
  };
  FrontPublicContactCategory.findOne = () =>
    query({ cat_id: 10, cat_status: 1, is_delete: 0 });

  try {
    const updated = await updateMasterRecord(
      "contact-designations",
      15,
      {
        designation_hi: "पद",
        designation_en: "Role",
        cat_id: 10,
        status: "1",
      },
      { adminId: 1, roleId: 1 }
    );
    assert.equal(updateDocument.$set.status, "1");
    assert.equal(updated.status, "1");
  } finally {
    FrontPublicContactDesignation.findOne = originalDesignationFindOne;
    FrontPublicContactDesignation.findOneAndUpdate = originalDesignationUpdate;
    FrontPublicContactCategory.findOne = originalCategoryFindOne;
  }
});

test("shared master UI backend lists Master Designation with role names", async () => {
  const originalFind = MasterDesignation.find;
  const originalRoleFind = Role.find;
  MasterDesignation.find = () => query([{
    designation_id: 7,
    upm_id: 1,
    designation_name: "testt",
    designation_status: 1,
  }]);
  Role.find = () => query([{ id: 1, upm_name: "SUPER ADMIN", isdelete: 0 }]);

  try {
    const result = await listMasterRecords("master-designations", {
      adminId: 1,
      roleId: 1,
    });
    assert.equal(result.records[0].designation_id, 7);
    assert.equal(result.records[0].role_name, "SUPER ADMIN");
    assert.equal(result.records[0].designation_status, 1);
    assert.equal(result.roles[0].upm_name, "SUPER ADMIN");
  } finally {
    MasterDesignation.find = originalFind;
    Role.find = originalRoleFind;
  }
});

test("shared Master Designation create rejects duplicate names and unsupported delete", async () => {
  const originalFind = MasterDesignation.find;
  const originalRoleFindOne = Role.findOne;
  MasterDesignation.find = () => query([{ designation_name: "Nodal Officer" }]);
  Role.findOne = () => query({ id: 1, upm_name: "SUPER ADMIN", isdelete: 0 });

  try {
    await assert.rejects(
      createMasterRecord(
        "master-designations",
        {
          roleId: 1,
          designation_name: "Nodal  Officer",
          designation_status: "1",
        },
        { adminId: 1, roleId: 1 }
      ),
      /already exists/
    );
    await assert.rejects(
      deleteMasterRecord("master-designations", 7, { adminId: 1 }),
      /does not support delete/
    );
  } finally {
    MasterDesignation.find = originalFind;
    Role.findOne = originalRoleFindOne;
  }
});

test("maintenance status can only change to its opposite and is super-admin only", async () => {
  const originalFindOne = PortalMaintenance.findOne;
  PortalMaintenance.findOne = () =>
    query({ id: 4, maintenance_status: 0 });

  try {
    await assert.rejects(
      createPortalMaintenanceEntry(
        { maintenance_status: 0, remarks: "Still online" },
        { adminId: 1, roleId: 1 }
      ),
      (error) => error.statusCode === 409
    );
    await assert.rejects(
      createPortalMaintenanceEntry(
        { maintenance_status: 1, remarks: "Maintenance mode" },
        { adminId: 2, roleId: 2 }
      ),
      (error) => error.statusCode === 403
    );
  } finally {
    PortalMaintenance.findOne = originalFindOne;
  }
});

test("maintenance insertion advances the counter above imported IDs", async () => {
  const originalMaintenanceFind = PortalMaintenance.findOne;
  const originalMaintenanceCreate = PortalMaintenance.create;
  const originalCounterUpdate = Counter.findOneAndUpdate;
  let inserted;
  PortalMaintenance.findOne = () =>
    query({ id: 4, maintenance_status: 0 });
  PortalMaintenance.create = async (record) => {
    inserted = record;
    return record;
  };
  Counter.findOneAndUpdate = (_filter, update) => {
    if (update.$max) return Promise.resolve({});
    return {
      lean: async () => ({ sequence_value: 5 }),
    };
  };

  try {
    const record = await createPortalMaintenanceEntry(
      { maintenance_status: "1", remarks: "Planned maintenance" },
      { adminId: 1, roleId: 1 }
    );
    assert.equal(record.id, 5);
    assert.equal(record.maintenance_status, 1);
    assert.equal(inserted.created_by, 1);
  } finally {
    PortalMaintenance.findOne = originalMaintenanceFind;
    PortalMaintenance.create = originalMaintenanceCreate;
    Counter.findOneAndUpdate = originalCounterUpdate;
  }
});

test("maintenance status data handles the string status stored by legacy SQL", async () => {
  const originalFindOne = PortalMaintenance.findOne;
  const originalFind = PortalMaintenance.find;
  const originalCount = PortalMaintenance.countDocuments;

  PortalMaintenance.findOne = () =>
    query({ id: 4, maintenance_status: "1" });
  PortalMaintenance.find = () => query([]);
  PortalMaintenance.countDocuments = async () => 0;

  try {
    const data = await getPortalMaintenance({ roleId: 2 });
    assert.equal(data.isUnderMaintenance, true);
    assert.deepEqual(data.allowedStatuses, [0]);
    assert.equal(data.canToggle, false);
  } finally {
    PortalMaintenance.findOne = originalFindOne;
    PortalMaintenance.find = originalFind;
    PortalMaintenance.countDocuments = originalCount;
  }
});

test("ordinary users only list their own non-deleted locations", async () => {
  const originalFind = FrontPublicLocation.find;
  let capturedFilter;
  FrontPublicLocation.find = (filter) => {
    capturedFilter = filter;
    return query([]);
  };

  try {
    const result = await listMasterRecords("locations", {
      adminId: 5,
      roleId: 3,
    });
    assert.deepEqual(capturedFilter, { is_delete: 0, added_by: 5 });
    assert.equal(result.permissions.canSetStatus, false);
  } finally {
    FrontPublicLocation.find = originalFind;
  }
});
