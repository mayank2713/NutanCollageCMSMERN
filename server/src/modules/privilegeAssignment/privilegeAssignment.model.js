import mongoose from "mongoose";

const privilegeAssignmentSchema = new mongoose.Schema(
  {
    id: { type: Number, index: true },

    actual_admin_user: { type: Number, default: 0 },
    fk_admin_id: { type: Number, required: true, index: true },
    fk_department_id: { type: Number, default: 0 },
    fk_designation_id: { type: Number, default: 0 },
    fk_upm_id: { type: Number, required: true, index: true },

    // Original CMS hierarchy
    fk_circle_id: { type: Number, default: 0 },
    fk_division_id: { type: Number, default: 0 },
    fk_sub_division_id: { type: Number, default: 0 },
    fk_depot_id: { type: Number, default: 0 },
    fk_beat_id: { type: Number, default: 0 },

    // Transitional fields retained for compatibility
    fk_gram_panchayat_code: { type: Number, default: 0 },
    fk_block_code: { type: Number, default: 0 },
    fk_district_code: { type: Number, default: 0 },
    fk_gp_id: { type: Number, default: 0 },

    from_date: { type: Date, default: null },
    to_date: { type: Date, default: null },

    additional_charge_reason: { type: Number, default: 0 },
    verification_doc: { type: String, default: null },
    remark: { type: String, default: null },

    status: { type: Number, default: 0 },
    added_by: { type: Number, default: 0 },
    added_date: { type: Date, default: null },
    edit_by: { type: Number, default: 0 },
    edit_date: { type: Date, default: null },

    is_default: { type: Number, default: 0 },
    is_delete: { type: Number, default: 0 },
  },
  {
    collection: "tbl_admin_privilege",
    timestamps: false,
    strict: false,
  }
);

privilegeAssignmentSchema.index({
  fk_admin_id: 1,
  status: 1,
  is_delete: 1,
});

const PrivilegeAssignment = mongoose.model(
  "PrivilegeAssignment",
  privilegeAssignmentSchema,
  "tbl_admin_privilege"
);

export default PrivilegeAssignment;