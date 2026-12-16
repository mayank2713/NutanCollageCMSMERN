const superAdminOnlyMiddleware = (req, res, next) => {
  const activeRoleId = Number(req.activePrivilege?.role_id);

  if (activeRoleId !== 1) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Super Admin privileges are required.",
    });
  }

  return next();
};

export default superAdminOnlyMiddleware;