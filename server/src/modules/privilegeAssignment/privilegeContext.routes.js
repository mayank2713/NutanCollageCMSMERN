import express from "express";
import authMiddleware from "../../middlewares/auth.middleware.js";
import activePrivilegeMiddleware from "../../middlewares/activePrivilege.middleware.js";

const router = express.Router();

// Both authentication and active privilege are required.
router.get(
  "/",
  authMiddleware,
  activePrivilegeMiddleware,
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Active privilege context resolved successfully.",
      data: {
        admin: req.user,
        privilege: {
          assignment_id: req.activePrivilege.assignment_id,
          role_id: req.activePrivilege.role_id,
          primary_role_id: req.activePrivilege.primary_role_id,
          role_name: req.activePrivilege.role_name,
          role_description: req.activePrivilege.role_description,
          scope: req.activePrivilege.scope,
          menu_ids: req.activePrivilege.menu_ids,
          menus: req.activePrivilege.menus.map((menu) => ({
            id: menu.id,
            menu_name: menu.menu_name,
            controller_name: menu.controller_name,
            icon_class: menu.icon_class,
            p_menu_id: menu.p_menu_id,
            s_order: menu.s_order,
            class_id: menu.class_id,
            action: menu.action,
          })),
        },
      },
    });
  }
);

export default router;
