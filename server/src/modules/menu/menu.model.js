
import mongoose from "mongoose";

const menuSchema = new mongoose.Schema(
  {
    // Original tbl_menus fields

    id: {
      type: Number,
      required: true,
      unique: true,
    },

    menu_name: {
      type: String,
      maxlength: 40,
      default: null,
    },

    controller_name: {
      type: String,
      required: true,
      maxlength: 50,
      default: "#",
    },

    icon_class: {
      type: String,
      maxlength: 50,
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
      maxlength: 15,
      default: null,
    },

    action: {
      type: String,
      maxlength: 50,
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
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

// Use the original collection name.
const Menu = mongoose.model("Menu", menuSchema, "tbl_menus");

export default Menu;
