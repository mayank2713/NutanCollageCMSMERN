
import mongoose from "mongoose";
import PublicFrontMenu from "./frontMenu.model.js";
import {
  FrontMenuType,
  FrontMenuPage,
  FrontMenuModule,
} from "./frontMenuLookup.model.js";
import Counter from "../menu/counter.model.js";
import { getNextSequence } from "../../utils/counter.util.js";

const COUNTER_NAME = "frontMenuId";

async function initializeCounter() {
  const highest = await PublicFrontMenu.findOne()
    .sort({ id: -1 })
    .select({ id: 1 })
    .lean();

  await Counter.findOneAndUpdate(
    { _id: COUNTER_NAME },
    { $max: { sequence_value: Number(highest?.id || 0) } },
    { upsert: true, new: true }
  );
}

const numberValue = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isInteger(number) ? number : fallback;
};

function validateMenu(data) {
  const errors = [];
  const location = numberValue(data.type_id ?? data.menu_type_id, -1);
  const contentType = numberValue(data.page_module_link, -1);
  const tab = numberValue(data.tab_same_new, -1);
  const userType = numberValue(data.user_type, -1);
  const position = numberValue(data.menu_position, 1);

  if (![1, 2, 3].includes(location)) errors.push("Please select a valid Menu Location.");
  if (![1, 2, 3, 4].includes(contentType)) errors.push("Please select a valid Menu Type.");

  if (!String(data.title_hi || "").trim() || String(data.title_hi).trim().length > 150) {
    errors.push("Hindi Menu Title is required and must not exceed 150 characters.");
  }

  if (!String(data.title_en || "").trim() || String(data.title_en).trim().length > 150) {
    errors.push("English Menu Title is required and must not exceed 150 characters.");
  }

  if (![1, 2].includes(tab)) errors.push("Please select a valid URL Open In option.");
  if (![0, 1, 2, 3, 4, 5].includes(userType)) errors.push("Please select a valid User Type.");

  if (String(data.icon_class || "").length > 40) {
    errors.push("Icon Class must not exceed 40 characters.");
  }

  if (![1, 2].includes(position)) {
    errors.push("Please select a valid Menu Position.");
  }

  if ([1, 2].includes(contentType)) {
    const selectedId = numberValue(data.page_module_id ?? (contentType === 1 ? data.page_id : data.module_id), 0);
    if (selectedId <= 0) errors.push("Please select a Page or Module.");
  }

  if (contentType === 3) {
    const url = String(data.custom_url ?? data.page_url ?? "").trim();
    if (!url || url.length > 255) errors.push("URL is required and must not exceed 255 characters.");
  }

  if (contentType === 4 && !String(data.html_block || "").trim()) {
    errors.push("HTML content is required.");
  }

  return errors;
}

function normalizeMenu(data) {
  const contentType = numberValue(data.page_module_link);
  const selectedId = numberValue(data.page_module_id);

  return {
    type_id: numberValue(data.type_id ?? data.menu_type_id),
    page_module_link: contentType,
    page_id: contentType === 1 ? (selectedId || numberValue(data.page_id)) : 0,
    module_id: contentType === 2 ? (selectedId || numberValue(data.module_id)) : 0,
    custom_url: contentType === 3
      ? String(data.custom_url ?? data.page_url ?? "").trim()
      : "",
    html_block: contentType === 4 ? String(data.html_block || "").trim() : "",
    title_hi: String(data.title_hi || "").trim(),
    title_en: String(data.title_en || "").trim(),
    icon_class: String(data.icon_class || "").trim(),
    menu_position: numberValue(data.menu_position, 1),
    tab_same_new: numberValue(data.tab_same_new, 1),
    mega_menu: data.mega_menu ? 1 : 0,
    user_type: numberValue(data.user_type),
  };
}

export async function getFrontMenuOptions() {
  const [locations, pages, modules] = await Promise.all([
    FrontMenuType.find({})
      .sort({ menu_type_id: 1 })
      .lean(),

    FrontMenuPage.find({ page_status: 1, is_delete: 0 })
      .select({ page_id: 1, page_url: 1, page_title_en: 1, page_title_hi: 1 })
      .sort({ page_url: 1 })
      .lean(),

    FrontMenuModule.find({})
      .select({ module_id: 1, module_name: 1, module_url: 1 })
      .sort({ module_url: 1 })
      .lean(),
  ]);

  return { locations, pages, modules };
}

export async function listFrontMenus(typeId) {
  const filter = {};
  if (typeId !== undefined && typeId !== null && typeId !== "") {
    const location = numberValue(typeId, -1);
    if (![1, 2, 3].includes(location)) {
      throw new Error("Invalid Menu Location.");
    }
    filter.type_id = location;
  }

  const [menus, locations] = await Promise.all([
    PublicFrontMenu.find(filter).sort({ menu_order: 1, id: 1 }).lean(),
    FrontMenuType.find({}).sort({ menu_type_id: 1 }).lean(),
  ]);

  const locationMap = new Map(
    locations.map((item) => [Number(item.menu_type_id), item.menu_type_title])
  );

  return menus.map((menu) => ({
    ...menu,
    menu_type_title: locationMap.get(Number(menu.type_id)) || "",
  }));
}

export async function getFrontMenuById(id) {
  const menu = await PublicFrontMenu.findOne({ id: numberValue(id, -1) }).lean();
  if (!menu) throw new Error("Front Menu record not found.");
  return menu;
}

export async function createFrontMenu(data, userId) {
  const errors = validateMenu(data);
  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.statusCode = 400;
    throw error;
  }

  const normalized = normalizeMenu(data);
  const maxOrder = await PublicFrontMenu.find({ type_id: normalized.type_id })
    .sort({ menu_order: -1 })
    .select({ menu_order: 1 })
    .limit(1)
    .lean();

  await initializeCounter();
  const id = await getNextSequence(COUNTER_NAME);

  const now = new Date();
  const document = {
    id,
    ...normalized,
    parent_id: 0,
    menu_order: Number(maxOrder[0]?.menu_order || 0) + 1,
    added_date: now,
    added_by: Number(userId) || 0,
    edit_date: now,
    edit_by: 0,
  };

  await PublicFrontMenu.create(document);
  return document;
}

export async function updateFrontMenu(id, data, userId) {
  const numericId = numberValue(id, -1);
  const existing = await PublicFrontMenu.findOne({ id: numericId });

  if (!existing) throw new Error("Front Menu record not found.");

  const errors = validateMenu(data);
  if (errors.length) {
    const error = new Error(errors.join(" "));
    error.statusCode = 400;
    throw error;
  }

  const normalized = normalizeMenu(data);

  Object.assign(existing, normalized, {
    edit_date: new Date(),
    edit_by: Number(userId) || 0,
  });

  await existing.save();
  return existing.toObject();
}



function flattenNestable(items, parentId = 0, result = []) {
  if (!Array.isArray(items)) return result;

  items.forEach((item, index) => {
    const id = numberValue(item.id, -1);
    if (id <= 0) return;

    const actualParentId = numberValue(
      item.parentID ?? item.parent_id,
      parentId
    );

    result.push({
      id,
      parent_id: actualParentId,
      menu_order: index + 1,
    });

    flattenNestable(item.children || [], id, result);
  });

  return result;
}


export async function saveFrontMenuHierarchy(data) {
  let parsed = data;

  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      throw new Error("Invalid menu hierarchy data.");
    }
  }

  const flattened = flattenNestable(parsed);
  if (!flattened.length) {
    throw new Error("No menu hierarchy data was provided.");
  }

  const ids = flattened.map((item) => item.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error("Duplicate menu IDs are not allowed.");
  }

  const existingCount = await PublicFrontMenu.countDocuments({ id: { $in: ids } });
  if (existingCount !== ids.length) {
    throw new Error("One or more menu records could not be found.");
  }

  const operations = flattened.map((item) => ({
    updateOne: {
      filter: { id: item.id },
      update: {
        $set: {
          parent_id: item.parent_id,
          menu_order: item.menu_order,
        },
      },
    },
  }));

  await PublicFrontMenu.bulkWrite(operations, { ordered: true });
  return { updated: flattened.length };
}

export async function deleteFrontMenu(id) {
  const numericId = numberValue(id, -1);
  const allMenus = await PublicFrontMenu.find({})
    .select({ id: 1, parent_id: 1 })
    .lean();

  if (!allMenus.some((item) => Number(item.id) === numericId)) {
    throw new Error("Front Menu record not found.");
  }

  const childrenByParent = new Map();

  for (const item of allMenus) {
    const parent = Number(item.parent_id || 0);
    if (!childrenByParent.has(parent)) childrenByParent.set(parent, []);
    childrenByParent.get(parent).push(Number(item.id));
  }

  const idsToDelete = [];
  const visited = new Set();
  const collect = (currentId) => {
    if (visited.has(currentId)) return;
    visited.add(currentId);
    idsToDelete.push(currentId);
    for (const childId of childrenByParent.get(currentId) || []) {
      collect(childId);
    }
  };

  collect(numericId);
  await PublicFrontMenu.deleteMany({ id: { $in: idsToDelete } });

  return { deleted: idsToDelete.length, ids: idsToDelete };
}
