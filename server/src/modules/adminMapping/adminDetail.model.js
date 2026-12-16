
import mongoose from "mongoose";

const adminDetailSchema = new mongoose.Schema(
  {
    admin_user_detail_id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },

    fk_admin_id: {
      type: Number,
      required: true,
      index: true,
    },

    fk_department_id: {
      type: Number,
      default: null,
    },

    fk_district_id: {
      type: Number,
      required: true,
      default: 0,
    },

    fk_gp_id: {
      type: Number,
      default: 0,
    },

    fk_gram_panchayat_code: {
      type: Number,
      default: 0,
    },

    fk_block_code: {
      type: Number,
      default: 0,
    },

    fk_district_code: {
      type: Number,
      default: 0,
    },

    employee_id: {
      type: String,
      default: null,
      maxlength: 11,
    },

    alternate_mobile_no: {
      type: String,
      default: null,
      maxlength: 13,
    },

    alternate_email: {
      type: String,
      default: null,
      maxlength: 64,
    },

    additional_charge: {
      type: String,
      default: null,
      maxlength: 64,
    },

    created_by: {
      type: Number,
      default: 0,
    },

    updated_by: {
      type: Number,
      default: 0,
    },

    created_date: {
      type: Date,
      default: null,
    },

    update_date: {
      type: Date,
      default: null,
    },

    status: {
      type: Number,
      default: 0,
    },
  },
  {
    collection: "tbl_admin_user_detail",
    timestamps: false,
    strict: false,
  }
);

// Match the original SQL indexes.
adminDetailSchema.index({ fk_district_id: 1 });
adminDetailSchema.index({ fk_gp_id: 1 });
adminDetailSchema.index({ fk_gram_panchayat_code: 1 });
adminDetailSchema.index({ fk_block_code: 1 });
adminDetailSchema.index({ fk_district_code: 1 });
adminDetailSchema.index({ created_by: 1 });
adminDetailSchema.index({ updated_by: 1 });
adminDetailSchema.index({ status: 1 });

const AdminDetail = mongoose.model(
  "AdminDetail",
  adminDetailSchema,
  "tbl_admin_user_detail"
);

export default AdminDetail;
