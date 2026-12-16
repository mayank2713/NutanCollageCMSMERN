import mongoose from "mongoose";

const designationSchema = new mongoose.Schema(
  {
    designation_id: { type: Number, required: true, index: true },
    upm_id: { type: Number, default: 0 },
    designation_name: { type: String, default: "" },
    designation_name_h: { type: String, default: null },
    added_by: { type: Number, default: 0 },
    added_date: { type: Date, default: null },
    edit_by: { type: Number, default: 0 },
    edit_date: { type: Date, default: null },
    designation_status: { type: Number, default: 1 },
  },
  {
    collection: "m_designation",
    timestamps: false,
    strict: false,
  }
);

export default mongoose.model("Designation", designationSchema);
