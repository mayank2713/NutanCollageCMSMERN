import mongoose from "mongoose";

const aclSchema = new mongoose.Schema(
  {
    auth_id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
      min: 1,
    },

    priviledge_id: {
      type: Number,
      required: true,
      min: 1,
    },

    menu_id: {
      type: Number,
      required: true,
      min: 1,
    },

    auth_function: {
      type: String,
      default: "",
      maxlength: 512,
    },

    added_date: {
      type: Date,
      default: null,
    },

    added_by: {
      type: Number,
      default: 0,
    },

    edit_date: {
      type: Date,
      default: null,
    },

    edit_by: {
      type: Number,
      default: 0,
    },

    status: {
      type: Number,
      enum: [0, 1],
      default: 1,
    },

    remote_address: {
      type: String,
      default: null,
      maxlength: 15,
    },
  },
  {
    collection: "tbl_auth_acl",
    versionKey: false,
  }
);

const ACL = mongoose.model("ACL", aclSchema);

export default ACL;