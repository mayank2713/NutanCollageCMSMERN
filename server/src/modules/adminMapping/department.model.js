import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema(
  {
    department_id: { 
        type: Number, 
        required: true 
    },
    sector_id: {
      type: String,
      default: "",
    },
    department_name_hi: {
      type: String,
      default: "",
    },
    department_name: {
      type: String,
      required: true,
    },
    department_status: {
      type: Number,
      default: 1,
    },
    added_by: {
      type: Number,
      default: null,
    },
    added_date: {
      type: Date,
      default: null,
    },
    edit_by: {
      type: Number,
      default: null,
    },
    edit_date: {
      type: Date,
      default: null,
    },
    is_delete: {
      type: String,
      default: "0",
    },
  },
  {
    collection: "m_department",
    timestamps: false,
    strict: false,
  }
);

departmentSchema.index(
  { department_id: 1 },
  { unique: true }
);

export default mongoose.model("Department", departmentSchema);