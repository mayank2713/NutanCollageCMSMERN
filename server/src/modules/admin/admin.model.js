import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    // Original CMS identifiers
    admin_id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },

    admin_username: {
      type: String,
      required: true,
    },

    admin_password: {
      type: String,
      default: null,
      select: false,
    },

    admin_fname: {
      type: String,
      default: "",
    },

    admin_lname: {
      type: String,
      default: "",
    },

    admin_designation: {
      type: Number,
      default: 0,
    },

    admin_email: {
      type: String,
      default: "",
    },

    admin_mobile: {
      type: String,
      default: "",
    },

    // Original CMS role
    admin_upm_id: {
      type: Number,
      default: 0,
    },

    admin_image: {
      type: String,
      default: "",
    },

    admin_last_login: {
      type: Date,
      default: null,
    },

    admin_add_date: {
      type: Date,
      default: null,
    },

    admin_added_by: {
      type: Number,
      default: null,
    },

    admin_edit_date: {
      type: Date,
      default: null,
    },

    admin_edit_by: {
      type: Number,
      default: null,
    },

    admin_failed_login_attempts: {
      type: Number,
      default: 0,
    },

    admin_last_failed_login: {
      type: Date,
      default: null,
    },

    admin_status: {
      type: Number,
      default: 1,
    },

    admin_pass_verify_code: {
      type: String,
      default: "",
    },

    exp_verify_date: {
      type: Date,
      default: null,
    },

    admin_email_verification_code: {
      type: String,
      default: "",
    },

    admin_email_verification_status: {
      type: Number,
      default: 0,
    },

    admin_email_verification_date: {
      type: Date,
      default: null,
    },

    admin_mobile_verification_code: {
      type: String,
      default: "",
    },

    admin_mobile_verification_status: {
      type: Number,
      default: 0,
    },

    admin_mobile_verification_date: {
      type: Date,
      default: null,
    },

    is_new_user: {
      type: Number,
      default: 0,
    },

    login_admin_mobile_otp: {
      type: String,
      default: "",
      select: false,
    },

    login_admin_mobile_otp_date: {
      type: Date,
      default: null,
    },

    login_admin_mobile_otp_status: {
      type: Number,
      default: 0,
    },

    is_transfer: {
      type: Number,
      default: 0,
    },

    login_auth_token: {
      type: String,
      default: null,
      select: false,
    },

    admin_password_new: {
      type: String,
      default: null,
      select: false,
    },

    department_id: {
      type: Number,
      default: null,
    },

    last_update_password_date: {
      type: Date,
      default: null,
    },

    // MERN authentication extensions
    password_hash: {
      type: String,
      default: null,
      select: false,
    },

    must_change_password: {
      type: Boolean,
      default: false,
    },

    password_updated_at: {
      type: Date,
      default: null,
    },

    failed_login_attempts: {
      type: Number,
      default: 0,
    },

    last_failed_login: {
      type: Date,
      default: null,
    },

    locked_until: {
      type: Date,
      default: null,
    },

    auth_token_version: {
      type: Number,
      default: 0,
    },

    password_reset_token_hash: {
      type: String,
      default: null,
      select: false,
    },

    password_reset_expires: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: false,
    collection: "tbl_admin",
  }
);

export default mongoose.model("Admin", adminSchema);