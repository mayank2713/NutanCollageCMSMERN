import mongoose from "mongoose";

const menuModuleLogSchema = new mongoose.Schema(
  {
    log_id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    module_id: {
      type: Number,
      required: true,
    },
    module_name: {
      type: String,
      required: true,
      maxlength: 100,
    },
    module_url: {
      type: String,
      required: true,
      maxlength: 100,
    },
    added_date: {
      type: Date,
      required: true,
    },
    added_by: {
      type: Number,
      required: true,
    },
    edit_date: {
      type: Date,
      default: null,
    },
    edit_by: {
      type: Number,
      default: 0,
    },
    remote_address: {
      type: String,
      maxlength: 15,
      default: null,
    },
    operation_type: {
      type: Number,
      required: true,
      enum: [1, 2],
    },
    log_created_by: {
      type: Number,
      required: true,
    },
    log_created_date: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: false,
    versionKey: false,
    collection: "tbl_menu_modules_log",
  }
);

export default mongoose.model("MenuModuleLog", menuModuleLogSchema);