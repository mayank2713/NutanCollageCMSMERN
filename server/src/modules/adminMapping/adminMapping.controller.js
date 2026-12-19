import {
  getAdministratorListing,
  getDesignationsByRole,
  getDepartmentsForUserCreation,
  listMasterDesignations,
  createMasterDesignation,
  updateMasterDesignation,
  getMasterDesignationById,
} from "./adminMapping.service.js";
import { ROLE_IDS } from "../role/rolePolicy.js";

function actorRoleId(req) {
  const primaryRoleId = Number(
    req.activePrivilege?.primary_role_id ?? 0
  );

  return primaryRoleId === ROLE_IDS.SUPER_ADMIN
    ? primaryRoleId
    : Number(req.activePrivilege?.role_id ?? 0);
}

function hasUserManagementAccess(req) {
  const primaryRoleId = Number(
    req.activePrivilege?.primary_role_id ?? 0
  );
  const activeRoleId = Number(
    req.activePrivilege?.role_id ?? 0
  );
  const menuIds = req.activePrivilege?.menu_ids || [];

  return (
    primaryRoleId === ROLE_IDS.SUPER_ADMIN ||
    (activeRoleId === ROLE_IDS.ADMINISTRATOR &&
      menuIds.some((id) => Number(id) === 4))
  );
}

export const listAdministrators = async (req, res) => {
  try {
    const currentRoleId = actorRoleId(req);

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
    if (!hasUserManagementAccess(req)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to create users.",
      });
    }

    const currentRoleId = actorRoleId(req);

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

function designationError(error) {
  const errors = {
    ADMIN_MAPPING_ACCESS_DENIED: [403, "You are not authorized to manage designations."],
    INVALID_DESIGNATION_ROLE: [400, "A valid role ID is required."],
    INVALID_DESIGNATION_STATUS: [400, "Please select a valid designation status."],
    INVALID_DESIGNATION_NAME: [400, "Designation must contain 2 to 50 characters."],
    INVALID_DESIGNATION_ID: [400, "A valid designation ID is required."],
    USER_ROLE_NOT_FOUND: [404, "Selected role was not found."],
    DESIGNATION_NOT_FOUND: [404, "Designation record was not found."],
    DESIGNATION_DUPLICATE: [409, "This designation already exists. Please try another name."],
  };
  return errors[error.message] || [500, "Unable to process designation request."];
}

export const listMasterDesignationsController = async (req, res) => {
  try {
    const result = await listMasterDesignations({
      currentRoleId: actorRoleId(req),
      search: req.query.search,
      roleId: req.query.roleId,
      status: req.query.status,
      page: req.query.page,
      limit: req.query.limit,
    });
    return res.json({ success: true, data: result.records, roles: result.roles, pagination: result.pagination });
  } catch (error) {
    const [status, message] = designationError(error);
    return res.status(status).json({ success: false, message });
  }
};

export const getMasterDesignationController = async (req, res) => {
  try {
    const record = await getMasterDesignationById({
      currentRoleId: actorRoleId(req),
      designationId: req.params.id,
    });
    return res.json({ success: true, data: record });
  } catch (error) {
    const [status, message] = designationError(error);
    return res.status(status).json({ success: false, message });
  }
};

export const createMasterDesignationController = async (req, res) => {
  try {
    const record = await createMasterDesignation({
      currentRoleId: actorRoleId(req),
      roleId: req.body.roleId,
      designation: req.body.designation_name,
      status: req.body.designation_status,
      adminId: req.user.admin_id,
    });
    return res.status(201).json({
      success: true,
      data: record,
      message: "Designation created successfully.",
    });
  } catch (error) {
    const [status, message] = designationError(error);
    return res.status(status).json({ success: false, message });
  }
};

export const updateMasterDesignationController = async (req, res) => {
  try {
    const record = await updateMasterDesignation({
      currentRoleId: actorRoleId(req),
      designationId: req.params.id,
      roleId: req.body.roleId,
      designation: req.body.designation_name,
      status: req.body.designation_status,
      adminId: req.user.admin_id,
    });
    return res.json({
      success: true,
      data: record,
      message: "Designation updated successfully.",
    });
  } catch (error) {
    const [status, message] = designationError(error);
    return res.status(status).json({ success: false, message });
  }
};

export const listDepartmentsForUserCreation = async (req, res) => {
  try {
    if (!hasUserManagementAccess(req)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access departments.",
      });
    }

    const currentRoleId = actorRoleId(req);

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
