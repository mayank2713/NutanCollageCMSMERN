
import mongoose from "mongoose";

const menuLogSchema = new mongoose.Schema(
  {
    log_id: {
      type: Number,
      required: true,
      unique: true,
    },
    id: {
      type: Number,
      required: true,
    },
    menu_name: {
      type: String,
      default: null,
    },
    controller_name: {
      type: String,
      required: true,
      default: "#",
    },
    icon_class: {
      type: String,
      default: null,
    },
    p_menu_id: {
      type: Number,
      default: null,
    },
    s_order: {
      type: Number,
      default: null,
    },
    class_id: {
      type: String,
      default: null,
    },
    action: {
      type: String,
      default: null,
    },
    tab_same_new: {
      type: Number,
      default: 1,
    },
    is_active: {
      type: Number,
      default: 1,
    },
    created_by: {
      type: Number,
      default: 0,
    },
    created_date: {
      type: Date,
      default: null,
    },
    updated_by: {
      type: Number,
      default: 0,
    },
    updated_date: {
      type: Date,
      default: null,
    },
    remote_address: {
      type: String,
      maxlength: 45,
      default: null,
    },
    log_created_by: {
      type: Number,
      required: true,
      default: 0,
    },
    log_created_date: {
      type: Date,
      required: true,
    },
    operation_type: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

const MenuLog = mongoose.model(
  "MenuLog",
  menuLogSchema,
  "tbl_menus_log"
);

export default MenuLog;
