import mongoose from "mongoose";

const roleSchema = new mongoose.Schema({
  id: { type: Number, unique: true, required: true, index: true },
  upm_name: { type: String, required: true, maxlength: 50 },
  upm_description: { type: String, required: true, maxlength: 350 },
  upm_range: { type: String, required: true, default: "1" },
  isdelete: { type: Number, enum: [0, 1], default: 0 },
  created_by: { type: Number, default: 0 },
  created_date: { type: Date, default: null },
  updated_by: { type: Number, default: 0 },
  updated_date: { type: Date, default: null },
  remote_address: { type: String, default: null },
}, { timestamps: false, collection: "tbl_user_previlege_master" });

roleSchema.index({ upm_name: 1 });
export default mongoose.model("Role", roleSchema);
