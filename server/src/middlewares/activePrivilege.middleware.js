
import {
  resolveAssignment,
  resolveDefaultAssignment,
  resolvePrimaryRole,
} from "../modules/privilegeAssignment/privilegeAssignment.service.js";

// --------------------------------------------------
// Active Privilege Context Middleware
// --------------------------------------------------
const activePrivilegeMiddleware = async (req, res, next) => {
  try {
    if (!req.user?.admin_id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    let resolved;

    // --------------------------------------------------
    // 1. Validate an explicitly selected session assignment.
    // Do not silently replace an invalid assignment.
    // --------------------------------------------------
    if (req.session.active_assignment_id) {
      try {
        resolved = await resolveAssignment(
          req.user.admin_id,
          req.session.active_assignment_id
        );
      } catch (error) {
        if (error.message !== "ASSIGNMENT_GRANT_NOT_AUTHORIZED") {
          throw error;
        }

        req.session.active_assignment_id = null;
        await new Promise((resolve, reject) => {
          req.session.save((saveError) => {
            if (saveError) reject(saveError);
            else resolve();
          });
        });

        resolved = await resolvePrimaryRole(req.user.admin_id);
      }
    } else {
      // --------------------------------------------------
      // 2. Try the eligible default privilege assignment.
      // --------------------------------------------------
      try {
        resolved = await resolveDefaultAssignment(req.user.admin_id);
      } catch (error) {
        // Primary-role fallback is allowed only when no
        // eligible default assignment exists.
        if (error.message !== "DEFAULT_ASSIGNMENT_NOT_FOUND") {
          throw error;
        }

        // --------------------------------------------------
        // 3. Fall back to the admin's configured primary role.
        // --------------------------------------------------
        resolved = await resolvePrimaryRole(req.user.admin_id);
      }

      // Save only a real privilege-assignment ID.
      if (resolved.assignment) {
        req.session.active_assignment_id = resolved.assignment.id;

        await new Promise((resolve, reject) => {
          req.session.save((error) => {
            if (error) reject(error);
            else resolve();
          });
        });
      }
    }

    const assignment = resolved.assignment;

    // --------------------------------------------------
    // 4. Attach the resolved privilege context.
    // --------------------------------------------------
    req.activePrivilege = {
      assignment_id: assignment?.id ?? null,
      admin_id: assignment?.fk_admin_id ?? req.user.admin_id,

      role_id: resolved.role.id,
      role_name: resolved.role.upm_name,
      role_description: resolved.role.upm_description,
      role_range: resolved.role.upm_range,
      primary_role_id: resolved.primaryRoleId,

      source: resolved.source,

      scope: {
        department_id: assignment?.fk_department_id ?? null,
        designation_id: assignment?.fk_designation_id ?? null,

        circle_id: assignment?.fk_circle_id ?? null,
        division_id: assignment?.fk_division_id ?? null,
        sub_division_id: assignment?.fk_sub_division_id ?? null,
        depot_id: assignment?.fk_depot_id ?? null,
        beat_id: assignment?.fk_beat_id ?? null,

        gram_panchayat_code:
          assignment?.fk_gram_panchayat_code ?? null,
        block_code: assignment?.fk_block_code ?? null,
        district_code: assignment?.fk_district_code ?? null,
        gp_id: assignment?.fk_gp_id ?? null,
      },

      menus: resolved.menus,
      menu_ids: resolved.menuIds,
    };

    return next();
  } catch (error) {
    console.error(
      "Active privilege middleware error:",
      error.message
    );

    const errorMap = {
      INVALID_ADMIN_ID: [
        400,
        "Invalid admin identity.",
      ],
      INVALID_ASSIGNMENT_ID: [
        400,
        "Invalid privilege assignment.",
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
      DEFAULT_ASSIGNMENT_NOT_FOUND: [
        403,
        "No eligible default privilege assignment is available.",
      ],
      MULTIPLE_DEFAULT_ASSIGNMENTS: [
        403,
        "Multiple default assignments exist. Contact the administrator.",
      ],
      ADMIN_NOT_FOUND_OR_INACTIVE: [
        403,
        "Admin account not found or inactive.",
      ],
      PRIMARY_ROLE_NOT_CONFIGURED: [
        403,
        "No primary role is configured for this admin.",
      ],
      PRIMARY_ROLE_NOT_FOUND_OR_INACTIVE: [
        403,
        "Primary role not found or inactive.",
      ],
    };

    const mappedError = errorMap[error.message];

    return res.status(mappedError?.[0] ?? 500).json({
      success: false,
      message:
        mappedError?.[1] ?? "Unable to resolve active privilege.",
    });
  }
};

export default activePrivilegeMiddleware;
