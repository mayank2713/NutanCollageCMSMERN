
import mongoose from "mongoose";

const frontMenuSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    type_id: {
      type: Number,
      required: true,
    },
    page_module_link: {
      type: Number,
      required: true,
    },
    page_id: {
      type: Number,
      default: 0,
    },
    module_id: {
      type: Number,
      default: 0,
    },
    custom_url: {
      type: String,
      default: "",
      maxlength: 255,
    },
    html_block: {
      type: String,
      default: "",
    },
    icon_class: {
      type: String,
      default: "",
      maxlength: 40,
    },
    title_hi: {
      type: String,
      required: true,
      maxlength: 150,
    },
    title_en: {
      type: String,
      required: true,
      maxlength: 150,
    },
    mega_menu: {
      type: Number,
      default: 0,
    },
    parent_id: {
      type: Number,
      default: 0,
    },
    tab_same_new: {
      type: Number,
      default: 1,
    },
    menu_order: {
      type: Number,
      default: 1,
    },
    added_date: {
      type: mongoose.Schema.Types.Mixed,
    },
    added_by: {
      type: Number,
      default: 0,
    },
    edit_date: {
      type: mongoose.Schema.Types.Mixed,
    },
    edit_by: {
      type: Number,
      default: 0,
    },
    menu_position: {
      type: Number,
      default: 0,
    },
    user_type: {
      type: Number,
      default: 0,
    },
  },
  {
    collection: "tbl_menu",
    strict: true,
    timestamps: false,
    versionKey: false,
  }
);

frontMenuSchema.index({ type_id: 1, parent_id: 1, menu_order: 1 });

const PublicFrontMenu =
  mongoose.models.PublicFrontMenu ||
  mongoose.model("PublicFrontMenu", frontMenuSchema, "tbl_menu");

export default PublicFrontMenu;
