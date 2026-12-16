
import mongoose from "mongoose";

const accessListSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },

    menu_id: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },

    auth_function_name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 512,
    },

    controller_title: {
      type: String,
      required: true,
      trim: true,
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
  },
  {
    collection: "tbl_auth_controller_function",
    versionKey: false,
  }
);

const AccessList = mongoose.model(
  "AccessList",
  accessListSchema
);

export default AccessList;
