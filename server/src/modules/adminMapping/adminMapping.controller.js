import {
  getAdministratorListing,
  getDesignationsByRole,
  getDepartmentsForUserCreation,
} from "./adminMapping.service.js";

export const listAdministrators = async (req, res) => {
  try {
    const currentRoleId = Number(req.activePrivilege?.role_id);

    if (!currentRoleId) {
      return res.status(403).json({
        success: false,
        message: "Active privilege context is required.",
      });
    }

    const result = await getAdministratorListing({
      currentRoleId,
      roleFilter: req.query.role,
      statusFilter: req.query.status,
      circleFilter: req.query.circle,
      divisionFilter: req.query.division,
      page: req.query.page,
      limit: req.query.limit,
    });

    return res.status(200).json({
      success: true,
      data: result.records,
      pagination: result.pagination,
    });
  } catch (error) {
    const errors = {
      ADMIN_MAPPING_ACCESS_DENIED: [
        403,
        "You are not authorized to access administrator mapping.",
      ],
      INVALID_ADMIN_STATUS_FILTER: [
        400,
        "Invalid administrator status filter.",
      ],
    };

    if (errors[error.message]) {
      return res.status(errors[error.message][0]).json({
        success: false,
        message: errors[error.message][1],
        code: error.message,
      });
    }

    console.error("Administrator mapping listing error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve administrator listing.",
    });
  }
};

export const listDesignationsByRole = async (req, res) => {
  try {
    const currentRoleId = Number(req.activePrivilege?.role_id);

    if (!currentRoleId) {
      return res.status(403).json({
        success: false,
        message: "Active privilege context is required.",
      });
    }

    const designations = await getDesignationsByRole({
      currentRoleId,
      selectedRoleId: req.query.roleId,
    });

    return res.status(200).json({
      success: true,
      data: designations,
    });
  } catch (error) {
    const errors = {
      USER_CREATION_ACCESS_DENIED: [
        403,
        "You are not authorized to create users.",
      ],
      INVALID_DESIGNATION_ROLE: [
        400,
        "A valid role ID is required.",
      ],
      USER_ROLE_NOT_ALLOWED: [
        403,
        "You are not allowed to create a user with this role.",
      ],
      USER_ROLE_NOT_FOUND: [
        404,
        "Selected role was not found.",
      ],
    };

    if (errors[error.message]) {
      return res.status(errors[error.message][0]).json({
        success: false,
        message: errors[error.message][1],
        code: error.message,
      });
    }

    console.error("Designation listing error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve designations.",
    });
  }
};
export const listDepartmentsForUserCreation = async (req, res) => {
  try {
    const currentRoleId = Number(req.activePrivilege?.role_id);

    const departments = await getDepartmentsForUserCreation({
      currentRoleId,
    });

    return res.status(200).json({
      success: true,
      message: "Department list fetched successfully.",
      data: departments,
    });
  } catch (error) {
    console.error("Department list fetch error:", error);

    if (error.message === "DEPARTMENT_ACCESS_DENIED") {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access departments.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to fetch department list.",
    });
  }
};
