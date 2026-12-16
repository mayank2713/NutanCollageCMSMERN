
import {
  createMenu,
  getAllMenus,
  getMenuTree,
  updateMenu,
  deleteMenuHierarchyTransactional,
  saveMenuHierarchy,
} from "./menu.service.js";

// ======================================================
// CREATE MENU
// ======================================================
export const createMenuController = async (req, res) => {
  try {
    const {
      menu_name,
      controller_name,
      icon_class,
      p_menu_id,
      s_order,
      class_id,
      action,
      tab_same_new,
      is_active,
    } = req.body;

    // Required fields
    if (
      typeof menu_name !== "string" ||
      typeof controller_name !== "string" ||
      typeof icon_class !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Menu Name, Controller Name and Icon Class are required.",
      });
    }

    const menuName = menu_name.trim();
    const controllerName = controller_name.trim();
    const iconClass = icon_class.trim();

    // Menu Name validation
    if (menuName.length < 2 || menuName.length > 40) {
      return res.status(400).json({
        success: false,
        message: "Menu Name must be between 2 and 40 characters.",
      });
    }

    // Controller Name validation
    if (
      controllerName.length > 50 ||
      !/^[a-zA-Z0-9/#]+$/.test(controllerName)
    ) {
      return res.status(400).json({
        success: false,
        message: "Controller Name contains invalid characters.",
      });
    }

    // Icon Class validation
    if (
      iconClass.length < 2 ||
      iconClass.length > 50 ||
      !/^[a-zA-Z0-9\s-]+$/.test(iconClass)
    ) {
      return res.status(400).json({
        success: false,
        message: "Icon Class contains invalid characters.",
      });
    }

    // Action validation (optional)
    if (
      action !== undefined &&
      action !== null &&
      action !== "" &&
      (typeof action !== "string" ||
        action.length > 50 ||
        !/^[a-zA-Z0-9/]+$/.test(action))
    ) {
      return res.status(400).json({
        success: false,
        message: "Action contains invalid characters.",
      });
    }

    // Parent ID validation
    if (
      p_menu_id !== undefined &&
      !Number.isInteger(Number(p_menu_id))
    ) {
      return res.status(400).json({
        success: false,
        message: "Parent Menu ID must be a valid integer.",
      });
    }

    // Order validation
    if (
      s_order !== undefined &&
      !Number.isInteger(Number(s_order))
    ) {
      return res.status(400).json({
        success: false,
        message: "Menu Order must be a valid integer.",
      });
    }

    // Tab behavior validation
    if (
      tab_same_new !== undefined &&
      ![1, 2].includes(Number(tab_same_new))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid tab behavior.",
      });
    }

    // Menu status validation
    if (
      is_active !== undefined &&
      ![0, 1].includes(Number(is_active))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu status.",
      });
    }

    // Create menu with legacy admin ID and request IP for audit fields
    const menu = await createMenu(
      {
        menu_name: menuName,
        controller_name: controllerName,
        icon_class: iconClass,
        p_menu_id: p_menu_id !== undefined ? Number(p_menu_id) : 0,
        s_order: s_order !== undefined ? Number(s_order) : 0,
        class_id,
        action,
        tab_same_new:
          tab_same_new !== undefined ? Number(tab_same_new) : 1,
        is_active: is_active !== undefined ? Number(is_active) : 1,
      },
      req.user?.admin_id ?? 0,
      req.ip ?? null
    );

    return res.status(201).json({
      success: true,
      message: "Menu created successfully.",
      data: menu,
    });
  } catch (error) {
    console.error("Create Menu Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create menu.",
    });
  }
};

// ======================================================
// GET ALL MENUS
// ======================================================
export const getMenusController = async (req, res) => {
  try {
    const menus = await getAllMenus();

    return res.status(200).json({
      success: true,
      count: menus.length,
      data: menus,
    });
  } catch (error) {
    console.error("Get Menus Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve menus.",
    });
  }
};

// ======================================================
// GET MENU TREE
// ======================================================
export const getMenuTreeController = async (req, res) => {
  try {
    const tree = await getMenuTree();

    return res.status(200).json({
      success: true,
      count: tree.length,
      data: tree,
    });
  } catch (error) {
    console.error("Get Menu Tree Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve menu tree.",
    });
  }
};

// ======================================================
// UPDATE MENU
// ======================================================
export const updateMenuController = async (req, res) => {
  try {
    console.log("UPDATE MENU REQUEST BODY:", req.body);

    const menuId = Number(req.params.id);

    if (!Number.isInteger(menuId) || menuId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu ID.",
      });
    }

    const {
      menu_name,
      controller_name,
      icon_class,
      p_menu_id,
      s_order,
      class_id,
      action,
      tab_same_new,
      is_active,
    } = req.body;

    // Menu Name validation
    if (
      typeof menu_name !== "string" ||
      menu_name.trim().length < 2 ||
      menu_name.trim().length > 40
    ) {
      return res.status(400).json({
        success: false,
        message: "Menu Name must be between 2 and 40 characters.",
        code: "MENU_NAME_VALIDATION_ERROR",
      });
    }

    // Controller Name validation
    if (
      controller_name !== undefined &&
      (typeof controller_name !== "string" ||
        controller_name.length > 50 ||
        !/^[a-zA-Z0-9/#]+$/.test(controller_name))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid controller name.",
      });
    }

    // Icon Class validation
    if (
      icon_class !== undefined &&
      (typeof icon_class !== "string" ||
        icon_class.length < 2 ||
        icon_class.length > 50 ||
        !/^[a-zA-Z0-9\s-]+$/.test(icon_class))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid icon class.",
      });
    }

    // Parent Menu ID validation
    if (
      p_menu_id !== undefined &&
      !Number.isInteger(Number(p_menu_id))
    ) {
      return res.status(400).json({
        success: false,
        message: "Parent menu ID must be an integer.",
      });
    }

    // Menu Order validation
    if (
      s_order !== undefined &&
      !Number.isInteger(Number(s_order))
    ) {
      return res.status(400).json({
        success: false,
        message: "Menu order must be an integer.",
      });
    }

    // Action validation
    if (
      action !== undefined &&
      (typeof action !== "string" ||
        action.length > 50 ||
        !/^[a-zA-Z0-9/]*$/.test(action))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid action.",
      });
    }

    // Tab behavior validation
    if (
      tab_same_new !== undefined &&
      ![1, 2].includes(Number(tab_same_new))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid tab behavior.",
      });
    }

    // Menu status validation
    if (
      is_active !== undefined &&
      ![0, 1].includes(Number(is_active))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu status.",
      });
    }

    const updatedMenu = await updateMenu(
      menuId,
      {
        menu_name: menu_name.trim(),
        controller_name,
        icon_class,
        p_menu_id:
          p_menu_id !== undefined ? Number(p_menu_id) : undefined,
        s_order:
          s_order !== undefined ? Number(s_order) : undefined,
        class_id,
        action,
        tab_same_new:
          tab_same_new !== undefined ? Number(tab_same_new) : undefined,
        is_active:
          is_active !== undefined ? Number(is_active) : undefined,
      },
      req.user?.admin_id ?? 0,
      req.ip ?? null
    );

    if (!updatedMenu) {
      return res.status(404).json({
        success: false,
        message: "Menu not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Menu updated successfully.",
      data: updatedMenu,
    });
  } catch (error) {
    console.error("Update Menu Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update menu.",
    });
  }
};

// ======================================================
// DELETE MENU HIERARCHY
// ======================================================
export const deleteMenuController = async (req, res) => {
  try {
    const menuId = Number(req.params.id);

    if (!Number.isInteger(menuId) || menuId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu ID.",
      });
    }

    const result = await deleteMenuHierarchyTransactional(
      menuId,
      req.user?.admin_id ?? 0,
      req.ip ?? null
    );

    return res.status(200).json({
      success: true,
      message: "Menu hierarchy deleted successfully.",
      data: result,
    });
  } catch (error) {
    if (error.message === "MENU_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Menu not found.",
      });
    }

    if (error.message === "ACCESS_LIST_DEPENDENCY") {
      return res.status(409).json({
        success: false,
        message:
          "To delete this menu first you have to delete it from Access List.",
      });
    }

    if (error.message === "ROLE_DEPENDENCY") {
      return res.status(409).json({
        success: false,
        message:
          "To delete this menu first you have to uncheck/deselect Privilege from Role Management.",
      });
    }

    console.error("Delete Menu Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete menu hierarchy.",
    });
  }
};

// ======================================================
// SAVE MENU HIERARCHY
// ======================================================
export const saveMenuHierarchyController = async (req, res) => {
  try {
    const { menuItems } = req.body;

    const result = await saveMenuHierarchy(menuItems);

    return res.status(200).json({
      success: true,
      message: "Menu hierarchy saved successfully.",
      data: result,
    });
  } catch (error) {
    const validationErrors = {
      INVALID_MENU_TREE: "Invalid menu tree payload.",
      DUPLICATE_MENU_ID: "Duplicate menu IDs were submitted.",
      MENU_CANNOT_BE_OWN_PARENT: "A menu cannot be its own parent.",
      INCOMPLETE_MENU_TREE: "The submitted menu tree is incomplete.",
      INVALID_PARENT_ID: "Invalid parent menu ID.",
      MENU_HIERARCHY_CYCLE: "Circular menu hierarchy detected.",
    };

    if (validationErrors[error.message]) {
      return res.status(400).json({
        success: false,
        message: validationErrors[error.message],
      });
    }

    console.error("Save Menu Hierarchy Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save menu hierarchy.",
    });
  }
};
