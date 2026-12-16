
import mongoose from "mongoose";

const accessListLogSchema = new mongoose.Schema(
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

    menu_id: {
      type: Number,
      required: true,
    },

    auth_function_name: {
      type: String,
      required: true,
      maxlength: 512,
    },

    controller_title: {
      type: String,
      required: true,
      maxlength: 100,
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
    collection: "tbl_auth_controller_function_log",
    versionKey: false,
  }
);

const AccessListLog = mongoose.model(
  "AccessListLog",
  accessListLogSchema
);

export default AccessListLog;
