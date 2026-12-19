import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import {
  deleteActivityRecord,
  exportActivityRecords,
  fetchActivityOptions,
  fetchActivityRecords,
} from "../../services/activityService";
import "./activity.css";

function responseMessage(error) {
  return error.response?.data?.message || error.message || "The request failed.";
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

function ActivityManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const { outputId, groupId, outcomeId, departmentId } = useParams();
  const [records, setRecords] = useState([]);
  const [options, setOptions] = useState({ groups: [], outcomes: [], outputs: [], departments: [] });
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.success || "");

  useEffect(() => {
    let active = true;
    fetchActivityOptions({ groupId, outcomeId })
      .then((response) => {
        if (active) setOptions(response.data.data || {});
      })
      .catch((requestError) => {
        if (active) setError(responseMessage(requestError));
      });
    return () => {
      active = false;
    };
  }, [groupId, outcomeId]);

  useEffect(() => {
    let active = true;
    fetchActivityRecords({
      outputId,
      groupId,
      outcomeId,
      departmentId,
      search: appliedSearch,
      page,
    })
      .then((response) => {
        if (!active) return;
        setRecords(response.data.data || []);
        setTotal(response.data.total || 0);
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
  }, [outputId, groupId, outcomeId, departmentId, appliedSearch, page]);

  function applySearch(event) {
    event.preventDefault();
    const nextSearch = search.trim();
    if (nextSearch === appliedSearch && page === 1) return;
    setPage(1);
    setLoading(true);
    setError("");
    setAppliedSearch(nextSearch);
  }

  async function exportRows() {
    setError("");
    try {
      const response = await exportActivityRecords({
        outputId,
        groupId,
        outcomeId,
        departmentId,
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "Activity_List.xls";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(responseMessage(requestError));
    }
  }

  async function removeActivity(record) {
    if (!window.confirm("Are you sure you want to permanently delete this activity?")) return;
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await deleteActivityRecord(record.activity_id);
      setNotice("Activity deleted successfully");
      if (records.length === 1 && page > 1) setPage((current) => current - 1);
      else {
        const response = await fetchActivityRecords({
          outputId,
          groupId,
          outcomeId,
          departmentId,
          search: appliedSearch,
          page,
        });
        setRecords(response.data.data || []);
        setTotal(response.data.total || 0);
      }
    } catch (requestError) {
      setError(responseMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  const group = options.groups?.find((item) => Number(item.group_id) === Number(groupId));
  const outcome = options.outcomes?.find((item) => Number(item.outcome_id) === Number(outcomeId));
  const output = options.outputs?.find((item) => Number(item.output_id) === Number(outputId));
  const department = options.departments?.find(
    (item) => Number(item.department_id) === Number(departmentId)
  );
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const formBase = `/admin/menu/301/activities/${outputId}/${groupId}/${outcomeId}/${departmentId}`;

  return (
    <div className="module-page activity-module">
      <ModulePageHeader
        title="Activity"
        description="Manage activities for the selected output and department."
        actions={
          <div className="activity-header-actions">
            <button className="btn btn-secondary" type="button" onClick={exportRows}>
              Export to Excel
            </button>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => navigate(`${formBase}/add`)}
            >
              Add Activity
            </button>
          </div>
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

        <form className="activity-filter-panel" onSubmit={applySearch}>
          <label>
            Search Output
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search description or output"
            />
          </label>
          <div className="activity-filter-actions">
            <button className="btn btn-primary" type="submit">Search</button>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => {
                if (!appliedSearch && page === 1) {
                  setSearch("");
                  return;
                }
                setSearch("");
                setLoading(true);
                setError("");
                setAppliedSearch("");
                setPage(1);
              }}
            >
              Reset
            </button>
          </div>
        </form>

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
              {loading ? (
                <tr><td colSpan="7">Loading activities…</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan="7">No records found.</td></tr>
              ) : records.map((record, index) => (
                <tr key={record.activity_id}>
                  <td>{(page - 1) * pageSize + index + 1}</td>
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
                        onClick={() => navigate(`${formBase}/${record.activity_id}/edit`)}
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
    </div>
  );
}

export default ActivityManagement;
