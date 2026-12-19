import mongoose from "mongoose";

const frontUserSchema = new mongoose.Schema(
  {
    user_id: { type: Number, required: true, unique: true },
    user_full_name: { type: String, default: "" },
    user_email: { type: String, default: "" },
    user_type: { type: Number, required: true },
    username: { type: String, default: "" },
    user_mobile: { type: mongoose.Schema.Types.Mixed, default: "" },
    user_email_verification_status: { type: Number, default: 0 },
    user_mobile_verification_status: { type: Number, default: 0 },
    status: { type: Number, default: 0 },
    user_source: { type: Number, default: 1 },
    add_date: { type: Date, default: null },
    modify_datetime_by_admin: { type: Date, default: null },
    modify_by_admin: { type: Number, default: 0 },
  },
  {
    collection: "tbl_users",
    strict: false,
    timestamps: false,
    versionKey: false,
  }
);

const adminActivityLogSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    log_uid: { type: Number, required: true },
    log_page: { type: String, required: true },
    log_activity: { type: String, required: true },
    log_user_data: { type: String, default: null },
    log_user_agent: { type: String, default: null },
    log_remote_address: { type: String, default: null },
    log_date_time: { type: Date, required: true },
  },
  {
    collection: "tbl_admin_activity_log",
    strict: false,
    timestamps: false,
    versionKey: false,
  }
);

export const FrontUser =
  mongoose.models.FrontUser ||
  mongoose.model("FrontUser", frontUserSchema);

export const FrontUserAdminActivityLog =
  mongoose.models.FrontUserAdminActivityLog ||
  mongoose.model("FrontUserAdminActivityLog", adminActivityLogSchema);
