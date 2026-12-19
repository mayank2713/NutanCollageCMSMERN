import { useCallback, useEffect, useState } from "react";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import Button from "../../components/common/Button";
import {
  createPortalMaintenanceEntry,
  fetchPortalMaintenance,
} from "../../services/masterManagementService";
import "../../styles/user-management.css";

const EMPTY_PAGE = {
  currentPage: 1,
  perPage: 10,
  totalRecords: 0,
  totalPages: 0,
};

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("en-IN");
}

function statusLabel(value) {
  return Number(value) === 1 ? "Under Maintenance" : "Portal Back Online";
}

export default function PortalMaintenanceManagement() {
  const [maintenance, setMaintenance] = useState({
    latest: null,
    isUnderMaintenance: false,
    canToggle: false,
    allowedStatuses: [],
    records: [],
    pagination: EMPTY_PAGE,
  });
  const [statusFilter, setStatusFilter] = useState("");
  const [formStatus, setFormStatus] = useState("");
  const [remarks, setRemarks] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetchPortalMaintenance({
        page,
        ...(statusFilter !== "" ? { status: statusFilter } : {}),
      });
      const data = response.data?.data || {};
      setMaintenance((previous) => ({
        ...previous,
        ...data,
        pagination: data.pagination || EMPTY_PAGE,
      }));
      setFormStatus(String(data.allowedStatuses?.[0] ?? ""));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to load portal maintenance history."
      );
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void Promise.resolve().then(loadRecords);
  }, [loadRecords]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await createPortalMaintenanceEntry({
        maintenance_status: formStatus,
        remarks,
      });
      setRemarks("");
      setNotice("Portal status updated successfully.");
      if (page === 1) {
        await loadRecords();
      } else {
        setPage(1);
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to update portal status."
      );
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.max(1, maintenance.pagination.totalPages || 1);
  const startRecord = maintenance.pagination.totalRecords
    ? (page - 1) * maintenance.pagination.perPage + 1
    : 0;
  const endRecord = Math.min(
    page * maintenance.pagination.perPage,
    maintenance.pagination.totalRecords
  );

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <ModulePageHeader
          title="Portal Maintenance"
          description="Control public portal availability and review previous status changes."
        />

        {error && <div className="user-alert user-alert-error" role="alert">{error}</div>}
        {notice && <div className="user-alert user-alert-success" role="status">{notice}</div>}

        <section className="user-table-card">
          <div className="user-table-heading">
            <div>
              <h2>Current Portal Status</h2>
              <p>
                {maintenance.latest
                  ? `Last changed ${formatDate(maintenance.latest.created_date)}`
                  : "No maintenance history is recorded; the public portal remains open."}
              </p>
            </div>
            <span className={`user-status ${maintenance.isUnderMaintenance ? "user-status-inactive" : "user-status-active"}`}>
              {maintenance.isUnderMaintenance ? "Under Maintenance" : "Portal Back Online"}
            </span>
          </div>

          {maintenance.canToggle && (
            <form className="master-maintenance-form" onSubmit={handleSubmit}>
              <div className="user-form-grid">
                <div className="user-form-field">
                  <label htmlFor="maintenance-status">Set Portal Status <span>*</span></label>
                  <select
                    id="maintenance-status"
                    required
                    value={formStatus}
                    disabled={saving || maintenance.allowedStatuses.length === 0}
                    onChange={(event) => setFormStatus(event.target.value)}
                  >
                    <option value="">-- Select Status --</option>
                    {maintenance.allowedStatuses.map((status) => (
                      <option key={status} value={status}>
                        {statusLabel(status)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="user-form-field">
                  <label htmlFor="maintenance-remarks">Remarks <span>*</span></label>
                  <input
                    id="maintenance-remarks"
                    type="text"
                    required
                    minLength={5}
                    maxLength={255}
                    value={remarks}
                    disabled={saving}
                    onChange={(event) => setRemarks(event.target.value)}
                    placeholder="Enter reason for this status change"
                  />
                </div>
              </div>
              <p className="user-form-hint">
                Only the Super Admin can change portal status. The next status must be the opposite of the current status.
              </p>
              <div className="user-form-actions">
                <Button
                  type="submit"
                  loading={saving}
                  disabled={
                    saving ||
                    !formStatus ||
                    maintenance.allowedStatuses.length === 0
                  }
                >
                  Submit Status Change
                </Button>
              </div>
            </form>
          )}
        </section>

        <section className="user-table-card">
          <div className="user-table-heading">
            <div>
              <h2>Maintenance History</h2>
              <p>{maintenance.pagination.totalRecords} record(s) found</p>
            </div>
            <div className="user-form-field master-search">
              <label htmlFor="maintenance-filter">Filter by status</label>
              <select
                id="maintenance-filter"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                <option value="1">Under Maintenance</option>
                <option value="0">Portal Back Online</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="user-loading" role="status">Loading maintenance history...</div>
          ) : maintenance.records.length === 0 ? (
            <div className="user-empty">
              <h3>No maintenance history found.</h3>
              <p>History will appear after the first portal status change.</p>
            </div>
          ) : (
            <>
              <div className="user-table-wrapper">
                <table className="user-table master-table">
                  <thead>
                    <tr>
                      <th>S.No.</th>
                      <th>Status</th>
                      <th>Remarks</th>
                      <th>Changed By</th>
                      <th>Changed Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {maintenance.records.map((record, index) => (
                      <tr key={record.id}>
                        <td>{startRecord + index}</td>
                        <td>
                          <span className={`user-status ${Number(record.maintenance_status) === 1 ? "user-status-inactive" : "user-status-active"}`}>
                            {statusLabel(record.maintenance_status)}
                          </span>
                        </td>
                        <td>{record.remarks || "—"}</td>
                        <td>{record.created_by_name || "—"}</td>
                        <td>{formatDate(record.created_date)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="cms-pagination">
                <div className="cms-pagination-info">
                  Showing <strong>{startRecord}</strong> to{" "}
                  <strong>{endRecord}</strong> of{" "}
                  <strong>{maintenance.pagination.totalRecords}</strong> records
                </div>
                <div className="cms-pagination-controls">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    Previous
                  </button>
                  <span aria-current="page">{page} / {totalPages}</span>
                  <button
                    type="button"
                    disabled={page >= totalPages || loading}
                    onClick={() =>
                      setPage((current) => Math.min(totalPages, current + 1))
                    }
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
