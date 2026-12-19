import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import {
  createActivityRecord,
  deleteActivityRecord,
  fetchActivityOptions,
  fetchActivityRecord,
  fetchActivityRecords,
  fetchActivityOverview,
  updateActivityRecord,
} from "../../services/activityService";
import "./activity.css";

const EMPTY_FORM = {
  description: "",
  activityType: "1",
  startDate: "",
  endDate: "",
  status: "1",
  dependencyIds: [],
};

const END_DATE_MAX = {
  1: "2024-02-29",
  2: "2024-12-31",
  3: "2026-12-31",
};

function responseMessage(error) {
  return error.response?.data?.message || error.message || "The request failed.";
}

function dateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function activityTypeLabel(value) {
  return ({
    1: "Short Term (Till 29 Feb)",
    2: "Medium Term (Upto one year)",
    3: "Long Term (Upto 3 year)",
    4: "Continuous",
  })[Number(value)] || "Continuous";
}

function ActivityForm() {
  const navigate = useNavigate();
  const {
    outputId,
    groupId,
    outcomeId,
    departmentId,
    activityId,
  } = useParams();
  const editing = Boolean(activityId);
  const basePath = `/admin/menu/301/activities/${outputId}/${groupId}/${outcomeId}/${departmentId}`;
  const [form, setForm] = useState(EMPTY_FORM);
  const [options, setOptions] = useState({
    groups: [],
    outcomes: [],
    outputs: [],
    departments: [],
    dependencies: [],
  });
  const [contextRecord, setContextRecord] = useState(null);
  const [records, setRecords] = useState([]);
  const [listPage, setListPage] = useState(1);
  const [listTotal, setListTotal] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [optionsResponse, listResponse] = await Promise.all([
          fetchActivityOptions({ groupId, outcomeId }),
          fetchActivityRecords({ outputId, groupId, outcomeId, departmentId, page: 1 }),
        ]);
        if (!active) return;
        const loadedOptions = optionsResponse.data.data || {};
        setOptions(loadedOptions);
        setRecords(listResponse.data.data || []);
        setListTotal(listResponse.data.total || 0);

        if (editing) {
          const recordResponse = await fetchActivityRecord(activityId);
          if (!active) return;
          const record = recordResponse.data.data;
          if (
            Number(record.fk_output_id) !== Number(outputId) ||
            Number(record.fk_group_id) !== Number(groupId) ||
            Number(record.fk_outcome_id) !== Number(outcomeId) ||
            Number(record.fk_department) !== Number(departmentId)
          ) {
            throw new Error("The activity does not belong to this output and department.");
          }
          setContextRecord({
            output_id: record.fk_output_id,
            fk_group_id: record.fk_group_id,
            fk_outcome_id: record.fk_outcome_id,
            fk_department: record.fk_department,
            canSelectDependencies: record.canSelectDependencies,
            dependenciesLocked: record.dependenciesLocked,
          });
          setForm({
            description: record.description || "",
            activityType: String(record.activity_type || 1),
            startDate: dateInput(record.start_date),
            endDate: dateInput(record.end_date),
            status: String(record.status),
            dependencyIds: (record.dependencyIds || []).map(String),
          });
        } else {
          const overviewResponse = await fetchActivityOverview({
            groupId,
            outcomeId,
            departmentId,
            page: 1,
          });
          if (!active) return;
          const mapping = (overviewResponse.data.data || []).find(
            (row) => Number(row.output_id) === Number(outputId)
          );
          if (!mapping) {
            throw new Error("This output is unavailable or is not assigned to the selected department.");
          }
          setContextRecord({
            ...mapping,
            canSelectDependencies: !mapping.fk_activity_id,
          });
        }
      } catch (requestError) {
        if (active) setError(responseMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [activityId, departmentId, editing, groupId, outcomeId, outputId]);

  const group = useMemo(
    () => options.groups?.find((item) => Number(item.group_id) === Number(groupId)),
    [groupId, options.groups]
  );
  const outcome = useMemo(
    () => options.outcomes?.find((item) => Number(item.outcome_id) === Number(outcomeId)),
    [options.outcomes, outcomeId]
  );
  const output = useMemo(
    () => options.outputs?.find((item) => Number(item.output_id) === Number(outputId)),
    [options.outputs, outputId]
  );
  const department = useMemo(
    () => options.departments?.find((item) => Number(item.department_id) === Number(departmentId)),
    [departmentId, options.departments]
  );

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const payload = {
        ...form,
        outputId,
        groupId,
        outcomeId,
        departmentId,
      };
      if (editing) {
        await updateActivityRecord(activityId, payload);
        navigate(basePath, { state: { success: "Data Updated successfully" } });
        return;
      }
      await createActivityRecord(payload);
      setNotice("Data successfully submitted");
      setForm(EMPTY_FORM);
      setListLoading(true);
      setListPage(1);
      const response = await fetchActivityRecords({
        outputId,
        groupId,
        outcomeId,
        departmentId,
        page: 1,
      });
      setRecords(response.data.data || []);
      setListTotal(response.data.total || 0);
    } catch (requestError) {
      setError(responseMessage(requestError));
    } finally {
      setSaving(false);
      setListLoading(false);
    }
  }

  async function removeActivity(record) {
    if (!window.confirm("Are you sure you want to delete this activity?")) return;
    setError("");
    setListLoading(true);
    try {
      await deleteActivityRecord(record.activity_id);
      const nextPage = records.length === 1 && listPage > 1 ? listPage - 1 : listPage;
      const response = await fetchActivityRecords({
        outputId,
        groupId,
        outcomeId,
        departmentId,
        page: nextPage,
      });
      setListPage(nextPage);
      setRecords(response.data.data || []);
      setListTotal(response.data.total || 0);
      setNotice("Activity deleted successfully");
      if (editing && Number(activityId) === Number(record.activity_id)) {
        navigate(basePath);
      }
    } catch (requestError) {
      setError(responseMessage(requestError));
    } finally {
      setListLoading(false);
    }
  }

  const pageTitle = editing ? "Edit Activity" : "Add Activity";
  const listPageCount = Math.max(1, Math.ceil(listTotal / 10));

  return (
    <div className="module-page activity-module">
      <ModulePageHeader
        title={pageTitle}
        description="Enter the planned activity details for the selected output."
        actions={
          <button className="btn btn-secondary" type="button" onClick={() => navigate(basePath)}>
            Back to Activities
          </button>
        }
      />
      <ModulePageLayout>
        {error && <div className="activity-alert activity-alert-error" role="alert">{error}</div>}
        {notice && <div className="activity-alert activity-alert-success" role="status">{notice}</div>}
        <div className="activity-context">
          <p><strong>Sankalp Head:</strong> {group?.tittle || "—"}</p>
          <p><strong>Outcome:</strong> {outcome?.description || "—"}</p>
          <p><strong>Output:</strong> {output?.output || "—"}</p>
          <p><strong>Department:</strong> {department?.department_name || "—"}</p>
        </div>

        {loading ? (
          <p>Loading activity form…</p>
        ) : (
          <form className="activity-form" onSubmit={submit}>
            <label className="activity-form-wide">
              Activity Description
              <textarea
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                minLength={10}
                maxLength={1000}
                required
              />
            </label>
            <label>
              Activity Type
              <select
                value={form.activityType}
                onChange={(event) => setForm({
                  ...form,
                  activityType: event.target.value,
                  endDate: event.target.value === "4" ? "" : form.endDate,
                })}
                required
              >
                <option value="1">Short Term (Till 29 Feb)</option>
                <option value="2">Medium Term (Upto one year)</option>
                <option value="3">Long Term (Upto 3 year)</option>
                <option value="4">Continuous</option>
              </select>
            </label>
            <label>
              Planned Start Date
              <input
                type="date"
                min="2023-04-01"
                value={form.startDate}
                onChange={(event) => setForm({ ...form, startDate: event.target.value })}
                required
              />
            </label>
            <label>
              Planned End Date
              <input
                type="date"
                min={form.startDate || "2023-04-02"}
                max={END_DATE_MAX[form.activityType]}
                value={form.endDate}
                onChange={(event) => setForm({ ...form, endDate: event.target.value })}
                required={form.activityType !== "4"}
                disabled={form.activityType === "4"}
              />
            </label>
            {editing && (
              <label>
                Status
                <select
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value })}
                >
                  <option value="1">Active</option>
                  <option value="0">Inactive</option>
                </select>
              </label>
            )}
            {contextRecord?.canSelectDependencies && !contextRecord?.dependenciesLocked && (
              <label className="activity-form-wide">
                Dependent Department
                <select
                  multiple
                  value={form.dependencyIds}
                  onChange={(event) => setForm({
                    ...form,
                    dependencyIds: Array.from(
                      event.target.selectedOptions,
                      (option) => option.value
                    ),
                  })}
                >
                  {options.dependencies?.map((item) => (
                    <option key={item.department_id} value={item.department_id}>
                      {item.department_name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="activity-form-actions">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? "Saving…" : editing ? "Update" : "Submit"}
              </button>
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => navigate(basePath)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <h2>Activity List</h2>
        <div className="activity-table-wrap">
          <table className="table activity-table">
            <thead>
              <tr>
                <th>Sr. No.</th>
                <th>Activity</th>
                <th>Type</th>
                <th>Planned Start Date</th>
                <th>Planned End Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {listLoading ? (
                <tr><td colSpan="7">Loading activities…</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan="7">No records found.</td></tr>
              ) : records.map((record, index) => (
                <tr key={record.activity_id}>
                  <td>{(listPage - 1) * 10 + index + 1}</td>
                  <td>{record.description}</td>
                  <td>{activityTypeLabel(record.activity_type)}</td>
                  <td>{formatDate(record.start_date)}</td>
                  <td>{formatDate(record.end_date)}</td>
                  <td>{Number(record.status) === 1 ? "Active" : "Inactive"}</td>
                  <td>
                    <div className="activity-record-actions">
                      <button
                        className="btn btn-sm btn-secondary"
                        type="button"
                        onClick={() => navigate(`${basePath}/${record.activity_id}/edit`)}
                      >
                        Edit
                      </button>
                      {!record.dependencies_locked && !record.has_progress && (
                        <button
                          className="btn btn-sm btn-danger"
                          type="button"
                          onClick={() => removeActivity(record)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="activity-pagination">
          <span>{listTotal} record(s)</span>
          <div>
            <button
              className="btn btn-secondary"
              type="button"
              disabled={listPage <= 1 || listLoading}
              onClick={async () => {
                const nextPage = listPage - 1;
                setListLoading(true);
                try {
                  const response = await fetchActivityRecords({
                    outputId, groupId, outcomeId, departmentId, page: nextPage,
                  });
                  setListPage(nextPage);
                  setRecords(response.data.data || []);
                  setListTotal(response.data.total || 0);
                } catch (requestError) {
                  setError(responseMessage(requestError));
                } finally {
                  setListLoading(false);
                }
              }}
            >
              Previous
            </button>
            <span>Page {listPage} of {listPageCount}</span>
            <button
              className="btn btn-secondary"
              type="button"
              disabled={listPage >= listPageCount || listLoading}
              onClick={async () => {
                const nextPage = listPage + 1;
                setListLoading(true);
                try {
                  const response = await fetchActivityRecords({
                    outputId, groupId, outcomeId, departmentId, page: nextPage,
                  });
                  setListPage(nextPage);
                  setRecords(response.data.data || []);
                  setListTotal(response.data.total || 0);
                } catch (requestError) {
                  setError(responseMessage(requestError));
                } finally {
                  setListLoading(false);
                }
              }}
            >
              Next
            </button>
          </div>
        </div>
      </ModulePageLayout>
    </div>
  );
}

export default ActivityForm;
