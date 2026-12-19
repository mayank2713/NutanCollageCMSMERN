
import {
  createRole,
  getRoleList,
  getRoleById,
  getPrivilegeMenuTree,
  updateRole,
} from "./role.service.js";

const getUserId = (req) =>
  Number(req.user?.admin_id ?? req.user?.id ?? 0) || 0;

// Admin Master access is based on the database-backed primary role,
// not the role selected for the current assignment.
const getPrimaryRoleId = (req) => {
  const roleId = Number(req.activePrivilege?.primary_role_id);

  return Number.isInteger(roleId) && roleId > 0
    ? roleId
    : 0;
};

export const listRoles = async (req, res) => {
  try {
    const roles = await getRoleList(getPrimaryRoleId(req));

    return res.status(200).json({
      success: true,
      data: roles,
    });
  } catch (e) {
    console.error("Role list error:", e);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve roles.",
    });
  }
};

export const roleDetail = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid role ID.",
      });
    }

    const role = await getRoleById(id);

    if (!role) {
      return res.status(404).json({
        success: false,
        message: "Role not found.",
      });
    }

    const menuTree = await getPrivilegeMenuTree(id);

    return res.status(200).json({
      success: true,
      data: { role, menuTree },
    });
  } catch (e) {
    console.error("Role detail error:", e);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve role.",
    });
  }
};

export const privilegeTree = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      data: await getPrivilegeMenuTree(),
    });
  } catch (e) {
    console.error("Privilege tree error:", e);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve menu privileges.",
    });
  }
};

export const addRole = async (req, res) => {
  try {
    const role = await createRole(
      req.body,
      getUserId(req),
      req.ip ?? null
    );

    return res.status(201).json({
      success: true,
      message: "Role created successfully.",
      data: role,
    });
  } catch (e) {
    const messages = {
      ROLE_NAME_VALIDATION_ERROR:
        "Role Name is required and must not exceed 50 characters.",
      ROLE_DESCRIPTION_VALIDATION_ERROR:
        "Role Description is required and must not exceed 350 characters.",
      ROLE_NAME_CHARACTERS_ERROR:
        "Role Name may contain letters, numbers, spaces, hyphens and parentheses only.",
      ROLE_DUPLICATE:
        "This role already exists. Please choose another name.",
      INVALID_PRIVILEGE_IDS:
        "Invalid menu privilege selection.",
    };

    if (messages[e.message]) {
      return res.status(400).json({
        success: false,
        message: messages[e.message],
        code: e.message,
      });
    }

    console.error("Create role error:", e);

    return res.status(500).json({
      success: false,
      message: "Failed to create role.",
    });
  }
};

export const editRole = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid role ID.",
      });
    }

    const role = await updateRole(
      id,
      req.body,
      getUserId(req),
      req.ip ?? null
    );

    return res.status(200).json({
      success: true,
      message: "Role updated successfully.",
      data: role,
    });
  } catch (e) {
    const messages = {
      ROLE_NOT_FOUND: [404, "Role not found."],
      ROLE_NAME_VALIDATION_ERROR: [
        400,
        "Role Name is required and must not exceed 50 characters.",
      ],
      ROLE_DESCRIPTION_VALIDATION_ERROR: [
        400,
        "Role Description is required and must not exceed 350 characters.",
      ],
      ROLE_NAME_CHARACTERS_ERROR: [
        400,
        "Role Name may contain letters, numbers, spaces, hyphens and parentheses only.",
      ],
      ROLE_STATUS_VALIDATION_ERROR: [400, "Invalid role status."],
      ROLE_DUPLICATE: [
        400,
        "This role already exists. Please choose another name.",
      ],
      INVALID_PRIVILEGE_IDS: [400, "Invalid menu privilege selection."],
    };

    if (messages[e.message]) {
      return res.status(messages[e.message][0]).json({
        success: false,
        message: messages[e.message][1],
        code: e.message,
      });
    }

    console.error("Update role error:", e);

    return res.status(500).json({
      success: false,
      message: "Failed to update role.",
    });
  }
};
