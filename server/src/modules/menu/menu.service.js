
import Menu from "./menu.model.js";
import Counter from "./counter.model.js";
import mongoose from "mongoose";
import MenuLog from "./menuLog.model.js";
import { getNextSequence } from "../../utils/counter.util.js";

const MENU_COUNTER_NAME = "menuId";

// ============================================================
// INITIALIZE MENU COUNTER
// ============================================================

const initializeMenuCounter = async () => {
  const highestMenu = await Menu.findOne()
    .sort({ id: -1 })
    .select("id")
    .lean();

  const highestId = highestMenu?.id || 0;

  await Counter.updateOne(
    { _id: MENU_COUNTER_NAME },
    { $max: { sequence_value: highestId } },
    { upsert: true }
  );
};

// ============================================================
// CREATE MENU
// ============================================================

export const createMenu = async (
  menuData,
  userId = 0,
  remoteAddress = null
) => {
  await initializeMenuCounter();

  const newId = await getNextSequence(MENU_COUNTER_NAME);

  // Match original CodeIgniter behavior.
  const highestOrderMenu = await Menu.findOne()
    .sort({ s_order: -1, id: -1 })
    .select("s_order")
    .lean();

  const nextOrder =
    (Number(highestOrderMenu?.s_order) || 0) + 1;

  const menu = new Menu({
    id: newId,
    menu_name: menuData.menu_name,
    controller_name: menuData.controller_name ?? "#",
    icon_class: menuData.icon_class ?? null,

    p_menu_id: 0,
    class_id: "title",
    s_order: nextOrder,

    action: menuData.action ?? null,
    tab_same_new: menuData.tab_same_new ?? 1,
    is_active: menuData.is_active ?? 1,

    created_by: Number(userId) || 0,
    created_date: new Date(),
    updated_by: 0,
    updated_date: null,
    remote_address: remoteAddress ?? null,
  });

  return await menu.save();
};

// ============================================================
// GET ALL MENUS
// ============================================================

export const getAllMenus = async () => {
  return await Menu.find()
    .sort({ p_menu_id: 1, s_order: 1, id: 1 })
    .lean();
};

// ============================================================
// GET MENU TREE
// ============================================================

export const getMenuTree = async () => {
  const menus = await Menu.find()
    .sort({ p_menu_id: 1, s_order: 1, id: 1 })
    .lean();

  const menuMap = new Map();

  menus.forEach((menu) => {
    menuMap.set(menu.id, {
      ...menu,
      children: [],
    });
  });

  const tree = [];

  menus.forEach((menu) => {
    const currentMenu = menuMap.get(menu.id);

    if (menu.p_menu_id === 0 || menu.p_menu_id === null) {
      tree.push(currentMenu);
    } else {
      const parentMenu = menuMap.get(menu.p_menu_id);

      if (parentMenu) {
        parentMenu.children.push(currentMenu);
      } else {
        tree.push(currentMenu);
      }
    }
  });

  return tree;
};

// ============================================================
// UPDATE MENU WITH AUDIT LOG
// ============================================================

export const updateMenu = async (
  menuId,
  updateData,
  userId = 0,
  remoteAddress = null
) => {
  const allowedFields = [
    "menu_name",
    "controller_name",
    "icon_class",
    "p_menu_id",
    "s_order",
    "class_id",
    "action",
    "tab_same_new",
    "is_active",
  ];

  const filteredData = {};

  allowedFields.forEach((field) => {
    if (updateData[field] !== undefined) {
      filteredData[field] = updateData[field];
    }
  });

  const session = await mongoose.startSession();

  try {
    let updatedMenu = null;

    await session.withTransaction(async () => {
      const existingMenu = await Menu.findOne({
        id: Number(menuId),
      })
        .session(session)
        .lean();

      if (!existingMenu) {
        return;
      }

      const updatedDate = new Date();

      const logId = await getNextSequence(
        "menuLogId",
        session
      );

      // Exclude original MongoDB _id to prevent duplicate keys.
      const { _id, ...previousMenuData } = existingMenu;

      const logEntry = {
        ...previousMenuData,
        log_id: logId,
        log_created_by: Number(userId) || 0,
        log_created_date: updatedDate,
        operation_type: 1,
        remote_address:
          remoteAddress ?? existingMenu.remote_address,
      };

      filteredData.updated_by = Number(userId) || 0;
      filteredData.updated_date = updatedDate;
      filteredData.remote_address = remoteAddress ?? null;

      await MenuLog.create([logEntry], { session });

      updatedMenu = await Menu.findOneAndUpdate(
        { id: Number(menuId) },
        { $set: filteredData },
        {
          returnDocument: "after",
          runValidators: true,
          session,
        }
      ).lean();
    });

    return updatedMenu;
  } finally {
    await session.endSession();
  }
};

// ============================================================
// DELETE SINGLE MENU
// Use deleteMenuHierarchyTransactional for normal UI deletion.
// ============================================================

export const deleteMenu = async (menuId) => {
  const deletedMenu = await Menu.findOneAndDelete({
    id: Number(menuId),
  }).lean();

  return deletedMenu;
};

// ============================================================
// GET MENU HIERARCHY IDS
// ============================================================

export const getMenuHierarchyIds = async (
  menuId,
  session = null
) => {
  const query = Menu.find(
    {},
    { id: 1, p_menu_id: 1, _id: 0 }
  );

  if (session) {
    query.session(session);
  }

  const allMenus = await query.lean();

  const menuMap = new Map(
    allMenus.map((menu) => [menu.id, menu])
  );

  if (!menuMap.has(Number(menuId))) {
    return [];
  }

  const hierarchyIds = [];
  const visited = new Set();
  const queue = [Number(menuId)];

  while (queue.length > 0) {
    const currentId = queue.shift();

    if (visited.has(currentId)) {
      continue;
    }

    visited.add(currentId);
    hierarchyIds.push(currentId);

    const children = allMenus.filter(
      (menu) => Number(menu.p_menu_id) === currentId
    );

    children.forEach((child) => {
      if (!visited.has(child.id)) {
        queue.push(child.id);
      }
    });
  }

  return hierarchyIds;
};

// ============================================================
// CHECK ACCESS LIST DEPENDENCY
// ============================================================

export const checkMenuAccessListUsage = async (
  menuIds,
  session = null
) => {
  if (!menuIds || menuIds.length === 0) {
    return 0;
  }

  const accessListCollection = mongoose.connection.collection(
    "tbl_auth_controller_function"
  );

  const options = {};

  if (session) {
    options.session = session;
  }

  return await accessListCollection.countDocuments(
    { menu_id: { $in: menuIds } },
    options
  );
};

// ============================================================
// CHECK ROLE MANAGEMENT DEPENDENCY
// ============================================================

export const checkMenuRoleAssignment = async (
  menuIds,
  session = null
) => {
  if (!menuIds || menuIds.length === 0) {
    return 0;
  }

  const privilegeCollection = mongoose.connection.collection(
    "tbl_user_previlege_master"
  );

  const options = {
    projection: { upm_range: 1 },
  };

  if (session) {
    options.session = session;
  }

  const privileges = await privilegeCollection
    .find({}, options)
    .toArray();

  const menuIdSet = new Set(menuIds.map(Number));

  let matchedCount = 0;

  for (const privilege of privileges) {
    if (!privilege.upm_range) {
      continue;
    }

    const assignedMenuIds = String(privilege.upm_range)
      .split(",")
      .map((id) => Number(id.trim()))
      .filter((id) => Number.isInteger(id));

    matchedCount += assignedMenuIds.filter(
      (id) => menuIdSet.has(id)
    ).length;
  }

  return matchedCount;
};

// ============================================================
// CREATE MENU DELETION AUDIT LOGS
// ============================================================

export const createMenuDeletionLogs = async (
  menuIds,
  logCreatedBy = 0,
  session = null
) => {
  if (!menuIds || menuIds.length === 0) {
    return [];
  }

  const query = Menu.find({
    id: { $in: menuIds },
  });

  if (session) {
    query.session(session);
  }

  const menusToLog = await query.lean();

  const logEntries = [];

  for (const menu of menusToLog) {
    const logId = await getNextSequence(
      "menuLogId",
      session
    );

    // Exclude the original MongoDB _id.
    const { _id, ...previousMenuData } = menu;

    logEntries.push({
      ...previousMenuData,
      log_id: logId,
      log_created_by: Number(logCreatedBy) || 0,
      log_created_date: new Date(),
      operation_type: 2,
    });
  }

  return logEntries;
};

// ============================================================
// DELETE MENU HIERARCHY TRANSACTIONALLY
// ============================================================

export const deleteMenuHierarchyTransactional = async (
  menuId,
  logCreatedBy = 0,
  remoteAddress = null
) => {
  const session = await mongoose.startSession();

  try {
    let deletionResult = null;

    await session.withTransaction(async () => {
      // 1. Find selected menu and all descendants.
      const menuIds = await getMenuHierarchyIds(
        menuId,
        session
      );

      if (menuIds.length === 0) {
        throw new Error("MENU_NOT_FOUND");
      }

      // 2. Check Access List dependencies.
      const accessListCount = await checkMenuAccessListUsage(
        menuIds,
        session
      );

      if (accessListCount > 0) {
        throw new Error("ACCESS_LIST_DEPENDENCY");
      }

      // 3. Check Role Management dependencies.
      const roleAssignmentCount = await checkMenuRoleAssignment(
        menuIds,
        session
      );

      if (roleAssignmentCount > 0) {
        throw new Error("ROLE_DEPENDENCY");
      }

      // 4. Create deletion audit records.
      // Correct argument order: menuIds, logCreatedBy, session.
      const logEntries = await createMenuDeletionLogs(
        menuIds,
        logCreatedBy,
        session
      );

      // 5. Insert audit records within the transaction.
      if (logEntries.length > 0) {
        await MenuLog.insertMany(logEntries, {
          session,
          ordered: true,
        });
      }

      // 6. Delete the complete hierarchy.
      const result = await Menu.deleteMany(
        { id: { $in: menuIds } },
        { session }
      );

      deletionResult = {
        deletedCount: result.deletedCount,
        menuIds,
      };
    });

    return deletionResult;
  } finally {
    await session.endSession();
  }
};

// ============================================================
// SAVE MENU HIERARCHY
// ============================================================

export const saveMenuHierarchy = async (menuItems) => {
  if (!Array.isArray(menuItems) || menuItems.length === 0) {
    throw new Error("INVALID_MENU_TREE");
  }

  const normalizedItems = menuItems.map((item) => ({
    id: Number(item.id),
    p_menu_id: Number(item.p_menu_id ?? 0),
    s_order: Number(item.s_order),
  }));

  // ----------------------------------------------------------
  // VALIDATE INDIVIDUAL RECORDS
  // ----------------------------------------------------------

  const submittedIds = new Set();

  for (const item of normalizedItems) {
    if (
      !Number.isInteger(item.id) ||
      item.id <= 0 ||
      !Number.isInteger(item.p_menu_id) ||
      item.p_menu_id < 0 ||
      !Number.isInteger(item.s_order) ||
      item.s_order < 1
    ) {
      throw new Error("INVALID_MENU_TREE");
    }

    if (submittedIds.has(item.id)) {
      throw new Error("DUPLICATE_MENU_ID");
    }

    if (item.id === item.p_menu_id) {
      throw new Error("MENU_CANNOT_BE_OWN_PARENT");
    }

    submittedIds.add(item.id);
  }

  // ----------------------------------------------------------
  // VERIFY COMPLETE MENU TREE
  // ----------------------------------------------------------

  const existingMenus = await Menu.find(
    {},
    { id: 1, _id: 0 }
  ).lean();

  const existingIds = new Set(
    existingMenus.map((menu) => menu.id)
  );

  if (
    existingIds.size !== submittedIds.size ||
    [...existingIds].some((id) => !submittedIds.has(id))
  ) {
    throw new Error("INCOMPLETE_MENU_TREE");
  }

  // ----------------------------------------------------------
  // VALIDATE PARENT IDs
  // ----------------------------------------------------------

  for (const item of normalizedItems) {
    if (
      item.p_menu_id !== 0 &&
      !submittedIds.has(item.p_menu_id)
    ) {
      throw new Error("INVALID_PARENT_ID");
    }
  }

  // ----------------------------------------------------------
  // PREVENT HIERARCHY CYCLES
  // ----------------------------------------------------------

  const parentMap = new Map(
    normalizedItems.map((item) => [
      item.id,
      item.p_menu_id,
    ])
  );

  for (const item of normalizedItems) {
    const visited = new Set();
    let currentId = item.id;

    while (currentId !== 0) {
      if (visited.has(currentId)) {
        throw new Error("MENU_HIERARCHY_CYCLE");
      }

      visited.add(currentId);

      currentId = parentMap.get(currentId);

      if (currentId === undefined) {
        throw new Error("INVALID_PARENT_ID");
      }
    }
  }

  // ----------------------------------------------------------
  // CALCULATE CLASS IDs USING LEGACY CODEIGNITER LOGIC
  // ----------------------------------------------------------

  const titleIds = new Set();

  for (const item of normalizedItems) {
    if (item.p_menu_id === 0 && item.id !== 1) {
      titleIds.add(item.id);
    } else {
      titleIds.add(item.p_menu_id);
    }
  }

  // ----------------------------------------------------------
  // SAVE HIERARCHY TRANSACTIONALLY
  // ----------------------------------------------------------

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      // 1. Update parent IDs and ordering.
      const operations = normalizedItems.map((item) => ({
        updateOne: {
          filter: { id: item.id },
          update: {
            $set: {
              p_menu_id: item.p_menu_id,
              s_order: item.s_order,
              updated_date: new Date(),
            },
          },
        },
      }));

      await Menu.bulkWrite(operations, {
        session,
        ordered: true,
      });

      // 2. Clear class_id for all menus except ID 1.
      await Menu.updateMany(
        { id: { $ne: 1 } },
        { $set: { class_id: null } },
        { session }
      );

      // 3. Assign "title" to calculated parent/root menus.
      if (titleIds.size > 0) {
        await Menu.updateMany(
          { id: { $in: [...titleIds] } },
          { $set: { class_id: "title" } },
          { session }
        );
      }
    });

    return {
      updatedCount: normalizedItems.length,
    };
  } finally {
    await session.endSession();
  }
};
