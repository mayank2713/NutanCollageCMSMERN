import mongoose from "mongoose";

const settingsSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    last_updated_on: { type: Date, required: true },
    edit_date: { type: Date, required: true },
    edit_by: { type: Number, required: true },
    website_name: { type: String, maxlength: 100 },
    tag_line_hi: { type: String, maxlength: 100 },
    tag_line_en: { type: String, maxlength: 100 },
    logo: { type: String, maxlength: 100 },
    favicon: { type: String },
    admin_logo: { type: String, maxlength: 100 },
    website_name_en: { type: String, maxlength: 200 },
    address_hi: { type: String },
    address_en: { type: String },
    tag_line_2_hi: { type: String, maxlength: 255 },
    cin_no: { type: String, maxlength: 50 },
    solgan: { type: String, maxlength: 255 },
    tag_line_2_en: { type: String, maxlength: 255 },
    timer: { type: Date },
  },
  {
    strict: false,
    timestamps: false,
    versionKey: false,
  }
);

export default mongoose.models.WebsiteSettings ||
  mongoose.model("WebsiteSettings", settingsSchema, "comm_settings");
