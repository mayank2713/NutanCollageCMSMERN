import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, Pencil, Plus, RotateCw, Search, Star, Trash2 } from "lucide-react";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import Button from "../../components/common/Button";
import { deletePage, fetchPages, setDefaultPage } from "../../services/pageService";
import "../../styles/menu-module.css";
import "../../styles/page-management.css";

const PAGE_SIZE = 10;

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN");
}

function statusLabel(value) {
  return Number(value) === 1 ? "Published" : "Pending";
}

export default function PageManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingAction, setSavingAction] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(location.state?.notice || "");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [deleteFilter, setDeleteFilter] = useState("");
  const [page, setPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({
    key: "page_id",
    direction: "desc",
  });
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    totalPages: 0,
  });

  const loadPages = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetchPages({
        page,
        limit: PAGE_SIZE,
        search,
        page_status: statusFilter,
        is_delete: deleteFilter,
        sort: sortConfig.key,
        direction: sortConfig.direction,
      });
      setRows(response.data.data || []);
      setPagination(response.data.pagination);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Unable to load Pages."
      );
    } finally {
      setLoading(false);
    }
  }, [deleteFilter, page, search, sortConfig, statusFilter]);

  useEffect(() => {
    void Promise.resolve().then(loadPages);
  }, [loadPages]);

  useEffect(() => {
    if (!location.state?.notice) return;
    navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const runPageAction = async (id, action, confirmMessage) => {
    if (!window.confirm(confirmMessage)) return;
    setSavingAction(`${action}-${id}`);
    setError("");
    setSuccess("");
    try {
      const response =
        action === "default"
          ? await setDefaultPage(id)
          : await deletePage(id);
      setSuccess(response.data.message || "Page updated.");
      await loadPages();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          `Unable to ${action === "default" ? "set the default page" : "delete the page"}.`
      );
    } finally {
      setSavingAction("");
    }
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const sortBy = (key) => {
    setPage(1);
    setSortConfig((current) => ({
      key,
      direction:
        current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const sortHeader = (label, key) => (
    <th
      scope="col"
      aria-sort={
        sortConfig.key === key
          ? sortConfig.direction === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
    >
      <button
        type="button"
        className="menu-module-sort"
        onClick={() => sortBy(key)}
      >
        {label}
        <span aria-hidden="true">
          {sortConfig.key !== key
            ? "↕"
            : sortConfig.direction === "asc"
              ? "↑"
              : "↓"}
        </span>
      </button>
    </th>
  );

  const startIndex = (pagination.page - 1) * PAGE_SIZE;

  return (
    <ModulePageLayout>
      <div className="page-management">
        <ModulePageHeader
          title="Manage Page"
          description="Create and maintain bilingual CMS pages and their publication settings."
          actions={
            <div className="menu-module-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={loadPages}
                disabled={loading}
              >
                <RotateCw size={15} aria-hidden="true" /> Refresh
              </Button>
              <Button type="button" onClick={() => navigate("/admin/pages/new")}>
                <Plus size={16} aria-hidden="true" /> Add Page
              </Button>
            </div>
          }
        />

        {error && <div className="menu-module-alert error" role="alert">{error}</div>}
        {success && <div className="menu-module-alert success" role="status">{success}</div>}

        <section className="menu-module-card" aria-labelledby="page-list-title">
          <div className="menu-module-card-heading">
            <div>
              <h2 id="page-list-title">Page List</h2>
              <p>{pagination.total} record(s) found</p>
            </div>
            <form className="page-list-filters" onSubmit={submitSearch}>
              <label className="visually-hidden" htmlFor="page-search">Search pages</label>
              <input
                id="page-search"
                className="menu-module-search"
                type="search"
                value={searchInput}
                placeholder="Search title or URL..."
                onChange={(event) => setSearchInput(event.target.value)}
              />
              <label className="visually-hidden" htmlFor="page-status-filter">Publication status</label>
              <select
                id="page-status-filter"
                value={statusFilter}
                onChange={(event) => {
                  setPage(1);
                  setStatusFilter(event.target.value);
                }}
              >
                <option value="">All statuses</option>
                <option value="1">Published</option>
                <option value="0">Pending</option>
              </select>
              <label className="visually-hidden" htmlFor="page-delete-filter">Delete status</label>
              <select
                id="page-delete-filter"
                value={deleteFilter}
                onChange={(event) => {
                  setPage(1);
                  setDeleteFilter(event.target.value);
                }}
              >
                <option value="">All records</option>
                <option value="0">Active</option>
                <option value="1">Deleted</option>
              </select>
              <Button type="submit" variant="secondary" aria-label="Search">
                <Search size={16} aria-hidden="true" />
              </Button>
            </form>
          </div>

          {loading ? (
            <div className="menu-module-state" role="status">Loading Pages...</div>
          ) : rows.length === 0 ? (
            <div className="menu-module-state">No Pages found.</div>
          ) : (
            <>
              <div className="menu-module-table-wrapper">
                <table className="menu-module-table page-list-table">
                  <thead>
                    <tr>
                      <th scope="col">S.No.</th>
                      {sortHeader("Title (Hindi)", "page_title_hi")}
                      {sortHeader("Title (English)", "page_title_en")}
                      {sortHeader("Last Updated By", "page_edit_by")}
                      {sortHeader("Last Updated Date", "page_edit_date")}
                      {sortHeader("Status", "page_status")}
                      {sortHeader("Deleted", "is_delete")}
                      {sortHeader("Default", "is_default")}
                      <th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((item, index) => (
                      <tr key={item.page_id}>
                        <td>{startIndex + index + 1}</td>
                        <td>
                          <span className="page-list-title">{item.page_title_hi}</span>
                          {["home-page-alert", "latest-alert-dept-user"].includes(item.page_url) && (
                            <small className="page-list-special">Protected alert content</small>
                          )}
                        </td>
                        <td>
                          <span className="page-list-title">{item.page_title_en}</span>
                          <small className="page-list-slug">/{item.page_url}</small>
                        </td>
                        <td>{item.edited_name || item.admin_name || "—"}</td>
                        <td>{formatDate(item.page_edit_date || item.page_added_date)}</td>
                        <td>
                          <span className={`page-status-badge ${Number(item.page_status) === 1 ? "published" : "pending"}`}>
                            {statusLabel(item.page_status)}
                          </span>
                        </td>
                        <td>{Number(item.is_delete) === 1 ? "Yes" : "No"}</td>
                        <td>{Number(item.is_default) === 1 ? "Yes" : "No"}</td>
                        <td>
                          <div className="menu-module-row-actions page-row-actions">
                            <button
                              type="button"
                              className="menu-module-edit"
                              title="Edit Page"
                              aria-label={`Edit ${item.page_title_en}`}
                              onClick={() => navigate(`/admin/pages/${item.page_id}/edit`)}
                            >
                              <Pencil size={14} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="page-default-action"
                              title={Number(item.is_default) === 1 ? "Current default page" : "Set as default page"}
                              aria-label={`Set ${item.page_title_en} as default page`}
                              disabled={Number(item.is_default) === 1 || savingAction === `default-${item.page_id}`}
                              onClick={() => runPageAction(
                                item.page_id,
                                "default",
                                "Are you sure you want to update the default page?"
                              )}
                            >
                              {Number(item.is_default) === 1 ? (
                                <Check size={14} aria-hidden="true" />
                              ) : (
                                <Star size={14} aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              className="menu-module-delete"
                              title="Soft delete Page"
                              aria-label={`Delete ${item.page_title_en}`}
                              disabled={Number(item.is_delete) === 1 || savingAction === `delete-${item.page_id}`}
                              onClick={() => runPageAction(
                                item.page_id,
                                "delete",
                                `Are you sure you want to delete "${item.page_title_en}"?`
                              )}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="menu-module-pagination">
                <span>
                  Showing {startIndex + 1} to {Math.min(startIndex + rows.length, pagination.total)} of {pagination.total} records
                </span>
                <div>
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    Previous
                  </button>
                  <span>Page {page} of {Math.max(1, pagination.totalPages)}</span>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </ModulePageLayout>
  );
}
