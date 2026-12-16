import mongoose from "mongoose";

const frontMenuSchema = new mongoose.Schema(
  {
    id: Number,
    type_id: Number,
    page_module_link: String,
    page_id: Number,
    module_id: Number,
    custom_url: String,
    html_block: String,
    icon_class: String,
    title_hi: String,
    title_en: String,
    mega_menu: Number,
    parent_id: Number,
    tab_same_new: Number,
    menu_order: Number,
    added_date: Date,
    added_by: Number,
    edit_date: Date,
    edit_by: Number,
    menu_position: Number,
    user_type: Number,
  },
  {
    timestamps: false,
    versionKey: false,
    strict: false,
    collection: "tbl_menu",
  }
);

export default mongoose.model("FrontMenu", frontMenuSchema);