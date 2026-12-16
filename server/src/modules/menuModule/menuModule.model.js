import mongoose from "mongoose";

const menuModuleSchema = new mongoose.Schema(
  {
    module_id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    module_name: {
      type: String,
      required: true,
      maxlength: 100,
      trim: true,
    },
    module_url: {
      type: String,
      required: true,
      maxlength: 100,
      trim: true,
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
  },
  {
    timestamps: false,
    versionKey: false,
    collection: "tbl_menu_modules",
  }
);

export default mongoose.model("MenuModule", menuModuleSchema);