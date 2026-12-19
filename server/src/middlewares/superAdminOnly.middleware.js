import Role from "../modules/role/role.model.js";
import { ROLE_IDS } from "../modules/role/rolePolicy.js";

const superAdminOnlyMiddleware = (req, res, next) => {
  const primaryRoleId = Number(
    req.activePrivilege?.primary_role_id
  );

  if (primaryRoleId !== ROLE_IDS.SUPER_ADMIN) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Super Admin privileges are required.",
    });
  }

  return Role.findOne({
    id: ROLE_IDS.SUPER_ADMIN,
    isdelete: 0,
  })
    .select("id")
    .lean()
    .then((role) => {
      if (!role) {
        return res.status(403).json({
          success: false,
          message: "Access denied. Super Admin privileges are required.",
        });
      }

      return next();
    });
};

export default superAdminOnlyMiddleware;