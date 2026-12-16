
import mongoose from "mongoose";

const lookupSchema = new mongoose.Schema(
  {},
  {
    strict: false,
    timestamps: false,
    versionKey: false,
  }
);

export const FrontMenuType =
  mongoose.models.FrontMenuType ||
  mongoose.model("FrontMenuType", lookupSchema, "tbl_menu_type");

export const FrontMenuPage =
  mongoose.models.FrontMenuPage ||
  mongoose.model("FrontMenuPage", lookupSchema, "tbl_pages");

export const FrontMenuModule =
  mongoose.models.FrontMenuModule ||
  mongoose.model("FrontMenuModule", lookupSchema, "tbl_menu_modules");
