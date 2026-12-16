import mongoose from "mongoose";

const roleLogSchema = new mongoose.Schema({
  id: { type: Number, unique: true, required: true },
  upm_id: { type: Number, required: true, index: true },
  upm_name: { type: String, required: true, maxlength: 50 },
  upm_description: { type: String, required: true, maxlength: 350 },
  upm_range: { type: String, required: true },
  upm_range_new: { type: String, default: null },
  isdelete: { type: Number, default: 0 },
  created_by: { type: Number, default: 0 },
  created_date: { type: Date, default: null },
  updated_by: { type: Number, default: 0 },
  updated_date: { type: Date, default: null },
  remote_address: { type: String, default: null },
  log_created_by: { type: Number, required: true },
  log_created_date: { type: Date, required: true },
}, { timestamps: false, collection: "tbl_user_previlege_master_log" });

export default mongoose.model("RoleLog", roleLogSchema);
