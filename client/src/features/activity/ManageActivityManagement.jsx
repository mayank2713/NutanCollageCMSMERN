import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import {
  createActivityBudget,
  exportActivityOverview,
  fetchActivityBudget,
  fetchActivityOptions,
  fetchActivityOverview,
} from "../../services/activityService";
import "./activity.css";

const EMPTY_OPTIONS = {
  groups: [],
  outcomes: [],
  outputs: [],
  departments: [],
};

function responseMessage(error) {
  return error.response?.data?.message || error.message || "The request failed.";
}

function budgetLabel(value) {
  if (Number(value) === 1) return "Yes";
  if (Number(value) === 2) return "No";
  return "Yet to enter";
}

function ManageActivityManagement() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    search: "",
    groupId: "",
    outcomeId: "",
    departmentId: "",
    mapped: "",
    activityCreated: "",
    status: "",
  });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [options, setOptions] = useState(EMPTY_OPTIONS);
  const [records, setRecords] = useState([]);
  const [permissions, setPermissions] = useState({});
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [budgetRow, setBudgetRow] = useState(null);
  const [budgetValue, setBudgetValue] = useState("");
  const [budgetLoading, setBudgetLoading] = useState(false);
  const [budgetSaving, setBudgetSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetchActivityOptions()
      .then((response) => {
        if (active) setOptions(response.data.data || EMPTY_OPTIONS);
      })
      .catch((requestError) => {
        if (active) setError(responseMessage(requestError));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchActivityOverview({ ...appliedFilters, page })
      .then((response) => {
        if (!active) return;
        setRecords(response.data.data || []);
        setTotal(response.data.total || 0);
        setPermissions(response.data.permissions || {});
      })
      .catch((requestError) => {
        if (active) setError(responseMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [appliedFilters, page]);

  async function handleGroupChange(event) {
    const groupId = event.target.value;
    setFilters((current) => ({ ...current, groupId, outcomeId: "" }));
    try {
      const response = await fetchActivityOptions({ groupId });
      setOptions((current) => ({
        ...current,
        outcomes: response.data.data?.outcomes || [],
        outputs: response.data.data?.outputs || [],
      }));
    } catch (requestError) {
      setError(responseMessage(requestError));
    }
  }

  async function handleOutcomeChange(event) {
    const outcomeId = event.target.value;
    setFilters((current) => ({ ...current, outcomeId }));
    try {
      const response = await fetchActivityOptions({
        groupId: filters.groupId,
        outcomeId,
      });
      setOptions((current) => ({
        ...current,
        outputs: response.data.data?.outputs || [],
      }));
    } catch (requestError) {
      setError(responseMessage(requestError));
    }
  }

  function applyFilters(event) {
    event.preventDefault();
    setPage(1);
    setLoading(true);
    setError("");
    setNotice("");
    setAppliedFilters({ ...filters });
  }

  function resetFilters() {
    const empty = {
      search: "",
      groupId: "",
      outcomeId: "",
      departmentId: "",
      mapped: "",
      activityCreated: "",
      status: "",
    };
    setFilters(empty);
    setPage(1);
    setLoading(true);
    setError("");
    setAppliedFilters({});
    setNotice("");
    fetchActivityOptions()
      .then((response) => setOptions(response.data.data || EMPTY_OPTIONS))
      .catch((requestError) => setError(responseMessage(requestError)));
  }

  async function exportRows() {
    setError("");
    try {
      const response = await exportActivityOverview(appliedFilters);
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Departmentactivity.xls";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(responseMessage(requestError));
    }
  }

  async function openBudget(row) {
    setBudgetRow(row);
    setBudgetValue("");
    setBudgetLoading(true);
    setError("");
    try {
      const response = await fetchActivityBudget(row.output_id, row.fk_department);
      const saved = response.data.data;
      setBudgetValue(saved ? String(saved.is_budget_required) : "");
    } catch (requestError) {
      setError(responseMessage(requestError));
      setBudgetRow(null);
    } finally {
      setBudgetLoading(false);
    }
  }

  async function saveBudget() {
    if (!budgetRow || !["1", "2"].includes(budgetValue)) return;
    if (!window.confirm("Submit this extra-budget response?")) return;
    setBudgetSaving(true);
    setError("");
    try {
      await createActivityBudget({
        outputId: budgetRow.output_id,
        departmentId: budgetRow.fk_department,
        isBudgetRequired: budgetValue,
      });
      setBudgetRow(null);
      setNotice("Budget response saved.");
      setLoading(true);
      setPage((current) => current);
      setAppliedFilters((current) => ({ ...current }));
    } catch (requestError) {
      setError(responseMessage(requestError));
    } finally {
      setBudgetSaving(false);
    }
  }

  const pageSize = 100;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="module-page activity-module">
      <ModulePageHeader
        title="Manage Activity"
        description="Review outputs assigned to departments and manage their activities."
        actions={
          <button className="btn btn-primary" type="button" onClick={exportRows}>
            Export to Excel
          </button>
        }
      />
      <ModulePageLayout>
        {error && <div className="activity-alert activity-alert-error" role="alert">{error}</div>}
        {notice && <div className="activity-alert activity-alert-success" role="status">{notice}</div>}

        <form className="activity-filter-panel" onSubmit={applyFilters}>
          <label>
            Search Output
            <input
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              placeholder="Search output"
            />
          </label>
          <label>
            Sankalp Head
            <select value={filters.groupId} onChange={handleGroupChange}>
              <option value="">All</option>
              {options.groups.map((item) => (
                <option key={item.group_id} value={item.group_id}>{item.tittle}</option>
              ))}
            </select>
          </label>
          <label>
            Outcome
            <select
              value={filters.outcomeId}
              onChange={handleOutcomeChange}
              disabled={!filters.groupId}
            >
              <option value="">All</option>
              {options.outcomes.map((item) => (
                <option key={item.outcome_id} value={item.outcome_id}>
                  {item.description}
                </option>
              ))}
            </select>
          </label>
          {permissions.canSelectDepartment && (
            <label>
              Department
              <select
                value={filters.departmentId}
                onChange={(event) => setFilters({ ...filters, departmentId: event.target.value })}
              >
                <option value="">All</option>
                {options.departments.map((item) => (
                  <option key={item.department_id} value={item.department_id}>
                    {item.department_name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Dependent Department Mapping
            <select
              value={filters.mapped}
              onChange={(event) => setFilters({ ...filters, mapped: event.target.value })}
            >
              <option value="">All</option>
              <option value="1">Mapped</option>
              <option value="0">Not mapped</option>
            </select>
          </label>
          <label>
            Activity Created
            <select
              value={filters.activityCreated}
              onChange={(event) => setFilters({ ...filters, activityCreated: event.target.value })}
            >
              <option value="">All</option>
              <option value="1">Yes</option>
              <option value="2">No</option>
            </select>
          </label>
          {permissions.canFilterOutputStatus && (
            <label>
              Output Status
              <select
                value={filters.status}
                onChange={(event) => setFilters({ ...filters, status: event.target.value })}
              >
                <option value="">Active</option>
                <option value="0">Inactive</option>
                <option value="1">Active</option>
              </select>
            </label>
          )}
          <div className="activity-filter-actions">
            <button className="btn btn-primary" type="submit">Search</button>
            <button className="btn btn-secondary" type="button" onClick={resetFilters}>Reset</button>
          </div>
        </form>

        <div className="activity-table-wrap">
          <table className="table activity-table">
            <thead>
              <tr>
                <th>Sr. No.</th>
                <th>Sankalp Head</th>
                <th>Outcome</th>
                <th>Output</th>
                <th>Department</th>
                <th>Created No. of Activity</th>
                <th>Extra Budget Required?</th>
                <th>Mapped with Dependent Department</th>
                {permissions.canFilterOutputStatus && <th>Output Status</th>}
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={permissions.canFilterOutputStatus ? 10 : 9}>Loading activities…</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan={permissions.canFilterOutputStatus ? 10 : 9}>No records found.</td></tr>
              ) : records.map((row, index) => (
                <tr key={`${row.output_id}-${row.fk_department}`}>
                  <td>{(page - 1) * pageSize + index + 1}</td>
                  <td>{row.group_title || "--"}</td>
                  <td>{row.outcome_description || "--"}</td>
                  <td>{row.output || "--"}</td>
                  <td>{row.department_name || "--"}</td>
                  <td>{row.activity_count || 0}</td>
                  <td>
                    {permissions.canSetBudget && !row.is_budget_required ? (
                      <button className="activity-link-button" type="button" onClick={() => openBudget(row)}>
                        Add response
                      </button>
                    ) : (
                      budgetLabel(row.is_budget_required)
                    )}
                  </td>
                  <td>{row.fk_activity_id ? "Yes" : "No"}</td>
                  {permissions.canFilterOutputStatus && (
                    <td>{Number(row.status) === 1 ? "Active" : "Inactive"}</td>
                  )}
                  <td>
                    {Number(row.status) !== 0 ? (
                      <button
                        className="btn btn-sm btn-primary"
                        type="button"
                        onClick={() => navigate(
                          `/admin/menu/301/activities/${row.output_id}/${row.fk_group_id}/${row.fk_outcome_id}/${row.fk_department}`
                        )}
                      >
                        Activities
                      </button>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="activity-pagination">
          <span>{total} record(s)</span>
          <div>
            <button
              className="btn btn-secondary"
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => {
                setLoading(true);
                setPage((current) => current - 1);
              }}
            >
              Previous
            </button>
            <span>Page {page} of {pageCount}</span>
            <button
              className="btn btn-secondary"
              type="button"
              disabled={page >= pageCount || loading}
              onClick={() => {
                setLoading(true);
                setPage((current) => current + 1);
              }}
            >
              Next
            </button>
          </div>
        </div>
      </ModulePageLayout>

      {budgetRow && (
        <div className="activity-modal-backdrop" role="presentation">
          <section className="activity-modal" role="dialog" aria-modal="true" aria-labelledby="activity-budget-title">
            <h2 id="activity-budget-title">Extra Budget Required</h2>
            <p>{budgetRow.output}</p>
            {budgetLoading ? (
              <p>Loading saved response…</p>
            ) : (
              <label>
                Is extra budget required?
                <select
                  value={budgetValue}
                  onChange={(event) => setBudgetValue(event.target.value)}
                  disabled={Boolean(budgetValue && budgetRow.is_budget_required)}
                >
                  <option value="">Select</option>
                  <option value="1">Yes</option>
                  <option value="2">No</option>
                </select>
              </label>
            )}
            <div className="activity-modal-actions">
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => setBudgetRow(null)}
              >
                Close
              </button>
              {!(budgetValue && budgetRow.is_budget_required) && (
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={budgetLoading || budgetSaving || !["1", "2"].includes(budgetValue)}
                  onClick={saveBudget}
                >
                  {budgetSaving ? "Saving…" : "Save"}
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default ManageActivityManagement;
