import mongoose from "mongoose";
import Role from "./role.model.js";
import RoleLog from "./roleLog.model.js";
import Menu from "../menu/menu.model.js";
import Counter from "../menu/counter.model.js";
import { getNextSequence } from "../../utils/counter.util.js";

const ROLE_COUNTER_NAME = "roleId";
const DISABLED_MENU_ID = 203;
const SUPER_ADMIN_ID = 1;

const initializeRoleCounter = async () => {
  const highest = await Role.findOne().sort({ id: -1 }).select("id").lean();
  await Counter.updateOne(
    { _id: ROLE_COUNTER_NAME },
    { $max: { sequence_value: highest?.id || 0 } },
    { upsert: true }
  );
};

const normalizeRoleName = (name) => String(name ?? "")
  .trim().replace(/[\s\t\n]+/g, "").toLowerCase();

const cleanPrivilegeIds = (ids) => {
  if (ids === undefined || ids === null) return ["1"];
  if (!Array.isArray(ids)) throw new Error("INVALID_PRIVILEGE_IDS");
  const cleaned = ids.map((v) => String(v).trim());
  if (cleaned.some((v) => !/^\d+$/.test(v))) throw new Error("INVALID_PRIVILEGE_IDS");
  return [...new Set(cleaned)];
};

const validateMenuIds = async (ids) => {
  const numericIds = ids.map(Number);
  const menus = await Menu.find({ id: { $in: numericIds } }).select("id").lean();
  const found = new Set(menus.map((m) => m.id));
  if (numericIds.some((id) => !found.has(id))) throw new Error("INVALID_PRIVILEGE_IDS");
};

export const getRoleList = async (currentRoleId = null) => {
  const roles = await Role.find().sort({ id: 1 }).lean();
  if (Number(currentRoleId) === 1) return roles;
  if (Number(currentRoleId) === 2) return roles.filter((r) => [2, 3, 4, 5].includes(r.id));
  return [];
};

export const getRoleById = async (id) => Role.findOne({ id: Number(id) }).lean();

export const getPrivilegeMenuTree = async (roleId = null) => {
  const menus = await Menu.find({ id: { $ne: DISABLED_MENU_ID } })
    .sort({ s_order: 1, id: 1 }).lean();
  const selectedRole = roleId ? await Role.findOne({ id: Number(roleId) }).lean() : null;
  const selectedIds = new Set((selectedRole?.upm_range || "").split(",").filter(Boolean));
  if (Number(roleId) === SUPER_ADMIN_ID) selectedIds.add(String(DISABLED_MENU_ID));

  const map = new Map(menus.map((m) => [m.id, { ...m, children: [], selected: selectedIds.has(String(m.id)) }]));
  const tree = [];
  for (const menu of menus) {
    const node = map.get(menu.id);
    if (menu.p_menu_id === 0 || menu.p_menu_id == null || !map.has(menu.p_menu_id)) tree.push(node);
    else map.get(menu.p_menu_id).children.push(node);
  }
  return tree;
};

export const createRole = async (data, userId = 0, ip = null) => {
  const name = String(data.upm_name ?? "").trim();
  const description = String(data.upm_description ?? "").trim();
  if (!name || name.length > 50) throw new Error("ROLE_NAME_VALIDATION_ERROR");
  if (!description || description.length > 350) throw new Error("ROLE_DESCRIPTION_VALIDATION_ERROR");
  if (!/^[a-zA-Z0-9()\-\s]*$/.test(name)) throw new Error("ROLE_NAME_CHARACTERS_ERROR");

  const normalized = normalizeRoleName(name);
  const existing = await Role.find().select("upm_name").lean();
  if (existing.some((r) => normalizeRoleName(r.upm_name) === normalized)) throw new Error("ROLE_DUPLICATE");

  const ids = cleanPrivilegeIds(data.ids);
  await validateMenuIds(ids);
  const range = ids.length ? ids.join(",") : "1";
  await initializeRoleCounter();
  const nextId = await getNextSequence(ROLE_COUNTER_NAME);
  return Role.create({
    id: nextId,
    upm_name: name.replace(/\s+/g, " ").replace(/\\b\\w/g, (c) => c.toUpperCase()),
    upm_description: description,
    upm_range: range,
    isdelete: 0,
    created_by: Number(userId) || 0,
    created_date: new Date(),
    remote_address: ip,
  });
};

export const updateRole = async (id, data, userId = 0, ip = null) => {
  const roleId = Number(id);
  const role = await Role.findOne({ id: roleId });
  if (!role) throw new Error("ROLE_NOT_FOUND");

  const name = String(data.upm_name ?? "").trim();
  const description = String(data.upm_description ?? "").trim();
  if (!name || name.length > 50) throw new Error("ROLE_NAME_VALIDATION_ERROR");
  if (!description || description.length > 350) throw new Error("ROLE_DESCRIPTION_VALIDATION_ERROR");
  if (!/^[a-zA-Z0-9()\-\s]*$/.test(name)) throw new Error("ROLE_NAME_CHARACTERS_ERROR");
  if (![0, 1].includes(Number(data.isdelete))) throw new Error("ROLE_STATUS_VALIDATION_ERROR");

  const normalized = normalizeRoleName(name);
  const otherRoles = await Role.find({ id: { $ne: roleId } }).select("upm_name").lean();
  if (otherRoles.some((r) => normalizeRoleName(r.upm_name) === normalized)) throw new Error("ROLE_DUPLICATE");

  const ids = cleanPrivilegeIds(data.ids);
  if (roleId === SUPER_ADMIN_ID && !ids.includes(String(DISABLED_MENU_ID))) ids.push(String(DISABLED_MENU_ID));
  await validateMenuIds(ids.filter((x) => Number(x) !== DISABLED_MENU_ID));
  const range = ids.length ? ids.join(",") : (roleId === SUPER_ADMIN_ID ? String(DISABLED_MENU_ID) : "1");
  const now = new Date();

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const logId = await getNextSequence("roleLogId");
      await RoleLog.create([{
        id: logId,
        upm_id: role.id,
        upm_name: role.upm_name,
        upm_description: role.upm_description,
        upm_range: role.upm_range,
        upm_range_new: range,
        isdelete: role.isdelete,
        created_by: role.created_by,
        created_date: role.created_date,
        updated_by: role.updated_by,
        updated_date: role.updated_date,
        remote_address: role.remote_address,
        log_created_by: Number(userId) || 0,
        log_created_date: now,
      }], { session });
      role.upm_name = name.replace(/\s+/g, " ").replace(/\\b\\w/g, (c) => c.toUpperCase());
      role.upm_description = description;
      role.upm_range = range;
      role.isdelete = Number(data.isdelete);
      role.updated_by = Number(userId) || 0;
      role.updated_date = now;
      role.remote_address = ip;
      await role.save({ session });
    });
  } finally { await session.endSession(); }
  return role.toObject();
};
