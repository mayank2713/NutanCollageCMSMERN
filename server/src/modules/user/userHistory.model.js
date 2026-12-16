
import mongoose from "mongoose";

const userHistorySchema = new mongoose.Schema(
  {
    admin_user_history_id: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    fname: {
      type: String,
      required: true,
      maxlength: 50,
      default: "",
    },
    lname: {
      type: String,
      required: true,
      maxlength: 50,
      default: "",
    },
    fk_admin_id: {
      type: Number,
      required: true,
      index: true,
    },
    alternate_mobile_no: {
      type: String,
      default: "",
      validate: {
        validator: (value) => value !== null && value !== undefined,
        message: "alternate_mobile_no cannot be null",
      },
    },
    alternate_email: {
      type: String,
      maxlength: 64,
      default: null,
    },
    joining_date: { type: Date, default: null },
    retirement_date: { type: Date, default: null },
    present_posting: { type: String, maxlength: 64, default: null },
    reporting_officer_designation: {
      type: String,
      maxlength: 64,
      default: null,
    },
    reporting_officer_name: {
      type: String,
      maxlength: 64,
      default: null,
    },
    additional_charge: {
      type: String,
      maxlength: 64,
      default: null,
    },
    employee_id: {
      type: Number,
      required: true,
      default: 0,
    },
    created_by: {
      type: Number,
      required: true,
      default: 0,
    },
    updated_by: {
      type: Number,
      required: true,
      default: 0,
    },
    updated_by_name: {
      type: String,
      maxlength: 50,
      default: null,
    },
    created_date: { type: Date, default: null },
    transfer_date: { type: Date, default: null },
    update_date: { type: Date, default: null },
    status: { type: Number, default: 0 },
    remark: { type: String, maxlength: 300, default: null },
  },
  {
    collection: "tbl_admin_user_history",
    timestamps: false,
    strict: false,
  }
);

export default mongoose.model("UserHistory", userHistorySchema);
