import Admin from "../modules/admin/admin.model.js";

const authMiddleware = async (req, res, next) => {
  try {
    if (!req.session || !req.session.authenticated || !req.session.admin_id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const admin = await Admin.findOne({
      admin_id: req.session.admin_id,
      admin_status: 1,
    });

    if (!admin) {
      req.session.destroy(() => {});
      return res.status(401).json({
        success: false,
        message: "Admin account is inactive or not found.",
      });
    }

    if (
      admin.auth_token_version !== req.session.auth_token_version
    ) {
      req.session.destroy(() => {});
      return res.status(401).json({
        success: false,
        message: "Session expired. Please login again.",
      });
    }

    req.user = {
      id: admin._id,
      admin_id: admin.admin_id,
      username: admin.admin_username,
      name: `${admin.admin_fname || ""} ${admin.admin_lname || ""}`.trim(),
      designation: admin.admin_designation,
    };

    next();
  } catch (error) {
    console.error("Authentication middleware error:", error);

    return res.status(500).json({
      success: false,
      message: "Authentication verification failed.",
    });
  }
};

export default authMiddleware;