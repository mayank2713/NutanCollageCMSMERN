import {
  getEligibleAssignments,
  resolveAssignment,
} from "./privilegeAssignment.service.js";
import PrivilegeAssignment from "./privilegeAssignment.model.js";

// --------------------------------------------------
// Get assignments available to the authenticated admin
// --------------------------------------------------
export const getMyAssignments = async (req, res) => {
  try {
    const adminId = req.user.admin_id;

    const assignments = await getEligibleAssignments(adminId);

    let activeAssignmentId = req.session.active_assignment_id;

    if (!activeAssignmentId) {
      const defaultAssignment = assignments.find(
        (assignment) => Number(assignment.is_default) === 1
      );

      if (defaultAssignment) {
        activeAssignmentId = defaultAssignment.id;

        req.session.active_assignment_id = activeAssignmentId;

        await new Promise((resolve, reject) => {
          req.session.save((error) => {
            if (error) reject(error);
            else resolve();
          });
        });
      }
    }

    let activeAssignment = null;

    if (activeAssignmentId) {
      try {
        const resolved = await resolveAssignment(
          adminId,
          activeAssignmentId
        );

        activeAssignment = resolved.assignment;
      } catch {
        activeAssignment = null;
        req.session.active_assignment_id = null;
      }
    }

    return res.status(200).json({
      success: true,
      message: "Privilege assignments retrieved successfully.",
      data: {
        active_assignment_id: activeAssignment?.id ?? null,

        assignments: assignments.map((assignment) => ({
          id: assignment.id,
          admin_id: assignment.fk_admin_id,
          role_id: assignment.fk_upm_id,

          department_id: assignment.fk_department_id,
          designation_id: assignment.fk_designation_id,

          circle_id: assignment.fk_circle_id,
          division_id: assignment.fk_division_id,
          sub_division_id: assignment.fk_sub_division_id,
          depot_id: assignment.fk_depot_id,
          beat_id: assignment.fk_beat_id,

          from_date: assignment.from_date,
          to_date: assignment.to_date,

          status: assignment.status,
          is_default: assignment.is_default,

          remark: assignment.remark,
        })),
      },
    });
  } catch (error) {
    console.error("Get assignments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve privilege assignments.",
    });
  }
};

// --------------------------------------------------
// Switch active privilege assignment
// --------------------------------------------------
export const switchAssignment = async (req, res) => {
  try {
    const adminId = req.user.admin_id;
    const assignmentId = Number(req.params.id);

    if (!Number.isInteger(assignmentId) || assignmentId < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid privilege assignment ID.",
      });
    }

    // Verify ownership, eligibility and active role.
    const resolved = await resolveAssignment(adminId, assignmentId);

    // Store only the validated assignment ID in the session.
    req.session.active_assignment_id = resolved.assignment.id;

    await new Promise((resolve, reject) => {
      req.session.save((error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    return res.status(200).json({
      success: true,
      message: "Privilege assignment switched successfully.",
      data: {
        active_assignment_id: resolved.assignment.id,
        admin_id: resolved.assignment.fk_admin_id,

        role: {
          id: resolved.role.id,
          name: resolved.role.upm_name,
          description: resolved.role.upm_description,
        },

        scope: {
          department_id: resolved.assignment.fk_department_id,
          designation_id: resolved.assignment.fk_designation_id,

          circle_id: resolved.assignment.fk_circle_id,
          division_id: resolved.assignment.fk_division_id,
          sub_division_id: resolved.assignment.fk_sub_division_id,
          depot_id: resolved.assignment.fk_depot_id,
          beat_id: resolved.assignment.fk_beat_id,
        },

        menu_ids: resolved.menuIds,
      },
    });
  } catch (error) {
    console.error("Switch assignment error:", error.message);

    const errorMap = {
      INVALID_ASSIGNMENT_ID: [
        400,
        "Invalid privilege assignment ID.",
      ],

      ASSIGNMENT_NOT_FOUND_OR_UNAUTHORIZED: [
        403,
        "Privilege assignment not found or unauthorized.",
      ],

      ASSIGNMENT_NOT_ELIGIBLE: [
        403,
        "Privilege assignment is not currently eligible.",
      ],

      ASSIGNMENT_GRANT_NOT_AUTHORIZED: [
        403,
        "This privilege assignment was not granted under the authorized role policy.",
      ],

      ASSIGNED_ROLE_NOT_FOUND_OR_INACTIVE: [
        403,
        "Assigned role is unavailable or inactive.",
      ],
    };

    const mappedError = errorMap[error.message];

    return res.status(mappedError?.[0] ?? 500).json({
      success: false,
      message:
        mappedError?.[1] ??
        "Unable to switch privilege assignment.",
    });
  }
};

// --------------------------------------------------
// Set default privilege assignment
// --------------------------------------------------
export const setDefaultAssignment = async (req, res) => {
  try {
    const adminId = req.user.admin_id;
    const assignmentId = Number(req.params.id);

    if (!Number.isInteger(assignmentId) || assignmentId < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid privilege assignment ID.",
      });
    }

    // Validate ownership, approval, eligibility and role.
    const resolved = await resolveAssignment(adminId, assignmentId);

    if (Number(resolved.assignment.status) !== 1) {
      return res.status(403).json({
        success: false,
        message: "Pending assignments cannot be set as default.",
      });
    }

    // Reset default flags only for this admin's assignments.
    await PrivilegeAssignment.updateMany(
      {
        fk_admin_id: adminId,
        is_delete: 0,
      },
      {
        $set: {
          is_default: 0,
        },
      }
    );

    // Set the selected assignment as default.
    const updated = await PrivilegeAssignment.updateOne(
      {
        id: assignmentId,
        fk_admin_id: adminId,
        status: 1,
        is_delete: 0,
      },
      {
        $set: {
          is_default: 1,
          edit_by: adminId,
          edit_date: new Date(),
        },
      }
    );

    if (updated.matchedCount !== 1) {
      return res.status(404).json({
        success: false,
        message: "Privilege assignment could not be updated.",
      });
    }

    // Update this session's active context as well.
    req.session.active_assignment_id = assignmentId;

    await new Promise((resolve, reject) => {
      req.session.save((error) => {
        if (error) reject(error);
        else resolve();
      });
    });

    return res.status(200).json({
      success: true,
      message: "Default privilege assignment updated successfully.",
      data: {
        default_assignment_id: assignmentId,
        role_id: resolved.role.id,
        role_name: resolved.role.upm_name,
      },
    });
  } catch (error) {
    console.error("Set default assignment error:", error.message);

    const errorMap = {
      INVALID_ASSIGNMENT_ID: [
        400,
        "Invalid privilege assignment ID.",
      ],

      ASSIGNMENT_NOT_FOUND_OR_UNAUTHORIZED: [
        403,
        "Privilege assignment not found or unauthorized.",
      ],

      ASSIGNMENT_NOT_ELIGIBLE: [
        403,
        "Privilege assignment is not currently eligible.",
      ],

      ASSIGNMENT_GRANT_NOT_AUTHORIZED: [
        403,
        "This privilege assignment was not granted under the authorized role policy.",
      ],

      ASSIGNED_ROLE_NOT_FOUND_OR_INACTIVE: [
        403,
        "Assigned role is unavailable or inactive.",
      ],
    };

    const mappedError = errorMap[error.message];

    return res.status(mappedError?.[0] ?? 500).json({
      success: false,
      message:
        mappedError?.[1] ??
        "Unable to set default privilege assignment.",
    });
  }
};