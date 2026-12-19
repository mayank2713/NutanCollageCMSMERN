import mongoose from "mongoose";

const pageLogSchema = new mongoose.Schema(
  {},
  {
    strict: false,
    timestamps: false,
    versionKey: false,
    collection: "tbl_pages_log",
  }
);

pageLogSchema.index({ log_id: 1 }, { unique: true, name: "page_log_id_unique" });

const PageLog =
  mongoose.models.CmsPageLog ||
  mongoose.model("CmsPageLog", pageLogSchema, "tbl_pages_log");

export default PageLog;
