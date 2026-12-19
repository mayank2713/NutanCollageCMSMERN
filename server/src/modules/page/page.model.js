import mongoose from "mongoose";

const pageSchema = new mongoose.Schema(
  {},
  {
    strict: false,
    timestamps: false,
    versionKey: false,
    collection: "tbl_pages",
  }
);

pageSchema.index({ page_id: 1 }, { unique: true, name: "page_id_unique" });
pageSchema.index({ page_url: 1 }, { unique: true, name: "page_url_unique" });

const Page =
  mongoose.models.CmsPage ||
  mongoose.model("CmsPage", pageSchema, "tbl_pages");

export default Page;
