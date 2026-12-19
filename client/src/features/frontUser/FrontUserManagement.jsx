import { useEffect, useState } from "react";
import { Eye, RotateCw, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import { fetchFrontUsers } from "../../services/frontUserService";
import "../../styles/menu-module.css";
import "./front-user.css";

const EMPTY_FILTERS = { search: "", status: "" };

function responseMessage(error) {
  return error.response?.data?.message || error.message || "The request failed.";
}

function userStatus(status) {
  const labels = {
    0: "Pending",
    1: "Active",
    2: "Rejected",
    3: "Inactive",
  };
  return labels[Number(status)] || "—";
}

function FrontUserManagement() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [records, setRecords] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchFrontUsers({ ...appliedFilters, page })
      .then((response) => {
        if (!active) return;
        setRecords(response.data.data || []);
        setTotal(response.data.total || 0);
        setTotalPages(response.data.totalPages || 0);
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
  }, [appliedFilters, page, refreshKey]);

  function submitSearch(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setPage(1);
    setAppliedFilters({ ...filters });
  }

  function clearSearch() {
    setLoading(true);
    setError("");
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  }

  return (
    <ModulePageLayout>
      <div className="menu-module-page front-user-page">
        <ModulePageHeader
          title="Front User"
          description="Review registered vendors and contractor users."
          actions={
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setLoading(true);
                setError("");
                setRefreshKey((current) => current + 1);
              }}
              disabled={loading}
              icon={<RotateCw size={15} aria-hidden="true" />}
            >
              Refresh
            </Button>
          }
        />
        <div className="front-user-note" role="note">
          Names encrypted by the legacy database cannot be decrypted in this environment and are not exposed. Search by user code, email, or mobile.
        </div>
        {error && <div className="menu-module-alert error" role="alert">{error}</div>}

        <section className="menu-module-card">
          <div className="menu-module-card-heading front-user-card-heading">
            <div>
              <h2>Vendor List</h2>
              <p>{total} record(s) found</p>
            </div>
            <form className="front-user-filters" onSubmit={submitSearch}>
              <label className="visually-hidden" htmlFor="front-user-search">Search users</label>
              <input
                id="front-user-search"
                className="menu-module-search"
                type="search"
                value={filters.search}
                placeholder="Search user code, email or mobile"
                onChange={(event) => setFilters((current) => ({
                  ...current,
                  search: event.target.value,
                }))}
              />
              <label className="visually-hidden" htmlFor="front-user-status">Filter by status</label>
              <select
                id="front-user-status"
                value={filters.status}
                onChange={(event) => setFilters((current) => ({
                  ...current,
                  status: event.target.value,
                }))}
              >
                <option value="">All statuses</option>
                <option value="1">Active</option>
                <option value="0">Inactive</option>
              </select>
              <Button type="submit" icon={<Search size={15} aria-hidden="true" />}>
                Search
              </Button>
              <Button type="button" variant="secondary" onClick={clearSearch}>
                Clear
              </Button>
            </form>
          </div>

          <div className="menu-module-table-wrapper">
            <table className="menu-module-table front-user-table">
              <thead>
                <tr>
                  <th>S.No.</th>
                  <th>User Name</th>
                  <th>User Code</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="7">Loading users...</td></tr>
                ) : records.length === 0 ? (
                  <tr><td colSpan="7">Record not found.</td></tr>
                ) : records.map((record, index) => (
                  <tr key={record.user_id}>
                    <td>{(page - 1) * 10 + index + 1}</td>
                    <td>
                      {record.nameEncrypted
                        ? <span title="Legacy encrypted name unavailable">Unavailable (encrypted)</span>
                        : record.name || "—"}
                    </td>
                    <td>{record.username || "—"}</td>
                    <td>{record.user_email || "—"}</td>
                    <td>{record.user_mobile || "—"}</td>
                    <td>
                      <span className={`front-user-status status-${Number(record.status)}`}>
                        {userStatus(record.status)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="front-user-view"
                        onClick={() => navigate(`/admin/menu/297/${record.user_id}`)}
                        aria-label={`View user ${record.user_id}`}
                      >
                        <Eye size={14} aria-hidden="true" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="menu-module-pagination">
            <span>Showing {records.length} of {total} user(s)</span>
            <div>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setPage((current) => Math.max(1, current - 1));
                }}
                disabled={loading || page <= 1}
              >
                Previous
              </button>
              <span>Page {page} of {Math.max(totalPages, 1)}</span>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setPage((current) => Math.min(totalPages, current + 1));
                }}
                disabled={loading || page >= totalPages}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </div>
    </ModulePageLayout>
  );
}

export default FrontUserManagement;
