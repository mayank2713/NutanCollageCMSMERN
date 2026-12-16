import mongoose from "mongoose";

const aclLogSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },

    auth_id: {
      type: Number,
      required: true,
    },

    priviledge_id: {
      type: Number,
      required: true,
    },

    menu_id: {
      type: Number,
      required: true,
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

    operation_type: {
      type: Number,
      enum: [1, 2],
      required: true,
    },

    log_created_by: {
      type: Number,
      default: 0,
    },

    log_created_date: {
      type: Date,
      required: true,
    },
  },
  {
    collection: "tbl_auth_acl_log",
    versionKey: false,
  }
);

const ACLLog = mongoose.model("ACLLog", aclLogSchema);

export default ACLLog;