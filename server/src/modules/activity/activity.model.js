import mongoose from "mongoose";
import Department from "../adminMapping/department.model.js";

function legacySchema(collection, fields) {
  return new mongoose.Schema(fields, {
    collection,
    timestamps: false,
    strict: false,
    versionKey: false,
  });
}

const groupSchema = legacySchema("tbl_group", {
  group_id: { type: Number, required: true, unique: true },
  tittle: { type: String, default: "" },
  status: { type: Number, default: 0 },
});

const outcomeSchema = legacySchema("tbl_outcome", {
  outcome_id: { type: Number, required: true, unique: true },
  fk_group_id: { type: Number, default: null },
  description: { type: String, default: "" },
  start_date: { type: Date, default: null },
  end_date: { type: Date, default: null },
  completion_timeline: { type: String, default: null },
  added_by: { type: Number, required: true },
  added_date: { type: Date, default: null },
  edit_by: { type: Number, default: null },
  edit_date: { type: Date, default: null },
  status: { type: Number, default: 0 },
});

const outputSchema = legacySchema("tbl_output", {
  output_id: { type: Number, required: true, unique: true },
  fk_group_id: { type: Number, default: null },
  fk_outcome_id: { type: Number, default: null },
  output: { type: String, default: "" },
  fk_department_bk: { type: Number, default: null },
  start_date: { type: Date, default: null },
  end_date: { type: Date, default: null },
  budget: { type: Number, default: null },
  completion_timeline: { type: String, default: null },
  tracker_type: { type: Number, required: true },
  status: { type: Number, required: true },
  added_by: { type: Number, default: 0 },
  added_date: { type: Date, required: true },
  edit_by: { type: Number, default: 0 },
  edit_date: { type: Date, required: true },
  output_type: { type: Number, default: 1 },
});

const outputDepartmentSchema = legacySchema("tbl_output_dept", {
  id: { type: Number, required: true, unique: true },
  fk_output_id: { type: Number, default: null },
  fk_dept_id: { type: Number, default: null },
  fk_activity_id: { type: Number, default: null },
  fk_activity_dept_id: { type: Number, default: null },
  fk_activity_dependency: { type: Number, default: null },
  added_date: { type: Date, default: null },
  added_by: { type: Number, default: 0 },
  status: { type: String, default: "0" },
  edit_by: { type: Number, default: 0 },
  edit_date: { type: Date, default: null },
});

const outputBudgetSchema = legacySchema("tbl_output_budget", {
  id: { type: Number, required: true, unique: true },
  fk_output_id: { type: Number, required: true },
  fk_dept_id: { type: Number, required: true },
  is_budget_required: { type: Number, default: 0 },
  added_date: { type: Date, default: null },
  added_by: { type: Number, default: 0 },
  status: { type: Number, default: 0 },
});

const activitySchema = legacySchema("tbl_activity", {
  activity_id: { type: Number, required: true, unique: true },
  fk_department: { type: Number, default: null },
  fk_group_id: { type: Number, default: null },
  fk_sub_group_id: { type: Number, default: null },
  fk_outcome_id: { type: Number, default: null },
  fk_output_id: { type: Number, default: null },
  description: { type: String, default: null },
  start_date: { type: Date, default: null },
  end_date: { type: Date, default: null },
  completion_timeline: { type: String, default: null },
  progress_type: { type: Number, default: 1 },
  target: { type: Number, default: 0 },
  added_by: { type: Number, required: true },
  added_date: { type: Date, default: null },
  edit_by: { type: Number, default: null },
  edit_date: { type: Date, default: null },
  status: { type: Number, required: true, default: 0 },
  activity_type: { type: Number, required: true, default: 1 },
});

const activityDependencySchema = legacySchema("tbl_activity_dependency", {
  id: { type: Number, required: true, unique: true },
  fk_activity_id: { type: Number, default: null },
  fk_department_id: { type: Number, default: null },
  added_by: { type: Number, required: true },
  added_date: { type: Date, default: null },
  status: { type: Number, default: null },
  remark: { type: String, default: null },
  edit_by: { type: Number, default: null },
  edit_date: { type: Date, default: null },
});

const activityLogSchema = legacySchema("tbl_activity_log", {
  id: { type: Number, required: true, unique: true },
  fk_activity_id: { type: Number, default: null },
  fk_department: { type: Number, default: null },
  fk_group_id: { type: Number, default: null },
  fk_sub_group_id: { type: Number, default: null },
  fk_outcome_id: { type: Number, default: null },
  fk_output_id: { type: Number, default: null },
  description: { type: String, default: null },
  start_date: { type: Date, default: null },
  end_date: { type: Date, default: null },
  completion_timeline: { type: String, default: null },
  progress_type: { type: Number, default: 1 },
  target: { type: Number, default: 0 },
  added_by: { type: Number, required: true },
  added_date: { type: Date, default: null },
  edit_by: { type: Number, default: null },
  edit_date: { type: Date, default: null },
  status: { type: Number, default: 0 },
  activity_type: { type: Number, default: 1 },
  activity_dependency: { type: String, default: null },
  log_type: { type: Number, default: 1 },
  ip_address: { type: String, default: null },
  log_added_by: { type: Number, required: true },
  log_added_date: { type: Date, required: true },
});

const activityProgressSchema = legacySchema("tbl_activity_progress", {
  progress_id: { type: Number, required: true, unique: true },
  fk_output_id: { type: Number, required: true },
  fk_department_id: { type: Number, required: true },
  fk_activity_id: { type: Number, required: true },
  is_nodal: { type: Number, required: true },
  actual_work_start_date: { type: Date, default: null },
  description: { type: String, default: null },
  remark: { type: String, default: null },
  percentage_of_completion: { type: Number, required: true },
  evidence_document_of_work_if_any: { type: String, default: null },
  actual_completion_date: { type: Date, default: null },
  reason_for_not_achiveing: { type: String, default: null },
  supportive_document_for_not_achiveing: { type: String, default: null },
  status: { type: Number, required: true },
  added_by: { type: Number, default: 0 },
  added_date: { type: Date, required: true },
  edit_by: { type: Number, default: 0 },
  edit_date: { type: Date, required: true },
});

const activityProgressHistorySchema = legacySchema(
  "tbl_activity_progress_history",
  {
    progress_history_id: { type: Number, required: true, unique: true },
    fk_progress_id: { type: Number, required: true },
    fk_output_id: { type: Number, required: true },
    fk_activity_id: { type: Number, required: true },
    fk_department_id: { type: Number, required: true },
    is_nodal: { type: Number, required: true },
    actual_work_start_date: { type: Date, default: null },
    description: { type: String, default: null },
    remark: { type: String, default: null },
    percentage_of_completion: { type: Number, required: true },
    evidence_document_of_work_if_any: { type: String, default: null },
    actual_completion_date: { type: Date, default: null },
    reason_for_not_achiveing: { type: String, default: null },
    supportive_document_for_not_achiveing: { type: String, default: null },
    status: { type: Number, required: true },
    added_by: { type: Number, default: 0 },
    added_date: { type: Date, required: true },
    edit_by: { type: Number, default: 0 },
    edit_date: { type: Date, required: true },
    remote_address: { type: String, default: null },
  }
);

export const ActivityGroup = mongoose.model("ActivityGroup", groupSchema);
export const ActivityOutcome = mongoose.model("ActivityOutcome", outcomeSchema);
export const ActivityOutput = mongoose.model("ActivityOutput", outputSchema);
export const ActivityOutputDepartment = mongoose.model(
  "ActivityOutputDepartment",
  outputDepartmentSchema
);
export const ActivityOutputBudget = mongoose.model(
  "ActivityOutputBudget",
  outputBudgetSchema
);
export const Activity = mongoose.model("Activity", activitySchema);
export const ActivityDependency = mongoose.model(
  "ActivityDependency",
  activityDependencySchema
);
export const ActivityLog = mongoose.model("ActivityLog", activityLogSchema);
export const ActivityProgress = mongoose.model(
  "ActivityProgress",
  activityProgressSchema
);
export const ActivityProgressHistory = mongoose.model(
  "ActivityProgressHistory",
  activityProgressHistorySchema
);

export { Department };
