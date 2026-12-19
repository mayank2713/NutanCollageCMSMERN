import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import Button from "../../components/common/Button";
import "../../styles/user-management.css";

const EMPTY_FORM = {
  roleId: "",
  designation_name: "",
  designation_status: "1",
};

export default function DesignationManagement() {
  const [records, setRecords] = useState([]);
  const [roles, setRoles] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, totalRecords: 0, totalPages: 0 });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/admin-mapping/master-designations", {
        params: {
          page,
          limit: 10,
          search,
          roleId: roleFilter,
          status: statusFilter,
        },
      });
      setRecords(response.data.data || []);
      setRoles(response.data.roles || []);
      setPagination(response.data.pagination || { page: 1, limit: 10, totalRecords: 0, totalPages: 0 });
    } catch (requestError) {
      setRecords([]);
      setError(requestError.response?.data?.message || "Unable to load designations.");
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, search, statusFilter]);

  useEffect(() => {
    void Promise.resolve().then(loadRecords);
  }, [loadRecords]);

  const visibleRecords = useMemo(() => records, [records]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setNotice("");
    setShowForm(true);
  };

  const openEdit = async (record) => {
    setError("");
    setNotice("");
    try {
      const response = await api.get(`/admin-mapping/master-designations/${record.designation_id}`);
      const detail = response.data.data || record;
      setEditingId(detail.designation_id);
      setForm({
        roleId: String(detail.upm_id || ""),
        designation_name: String(detail.designation_name || ""),
        designation_status: String(detail.designation_status === 1 ? 1 : 0),
      });
      setShowForm(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load designation details.");
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        roleId: form.roleId,
        designation_name: form.designation_name,
        designation_status: form.designation_status,
      };
      if (editingId === null) {
        await api.post("/admin-mapping/master-designations", payload);
        setNotice("Designation created successfully.");
      } else {
        await api.put(`/admin-mapping/master-designations/${editingId}`, payload);
        setNotice("Designation updated successfully.");
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadRecords();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to save designation.");
    } finally {
      setSaving(false);
    }
  };

  const totalPages = Math.max(1, pagination.totalPages || 1);

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <ModulePageHeader
          title="Designation"
          description="Manage role-linked admin designations. Contact Designation is maintained separately."
        />

        {error && <div className="user-alert user-alert-error" role="alert">{error}</div>}
        {notice && <div className="user-alert user-alert-success" role="status">{notice}</div>}

        <section className="user-table-card">
          <div className="user-table-heading">
            <div>
              <h2>Designation List</h2>
              <p>{pagination.totalRecords} record(s) found</p>
            </div>
            <Button type="button" onClick={openCreate}>Add Designation</Button>
          </div>

          <div className="user-form-grid">
            <div className="user-form-field">
              <label htmlFor="designation-search">Search</label>
              <input
                id="designation-search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search designation name"
              />
            </div>
            <div className="user-form-field">
              <label htmlFor="designation-role-filter">Level/Role</label>
              <select
                id="designation-role-filter"
                value={roleFilter}
                onChange={(event) => {
                  setRoleFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All roles</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>{role.upm_name}</option>
                ))}
              </select>
            </div>
            <div className="user-form-field">
              <label htmlFor="designation-status-filter">Status</label>
              <select
                id="designation-status-filter"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                <option value="1">Active</option>
                <option value="0">Inactive</option>
              </select>
            </div>
          </div>
        </section>

        {showForm && (
          <section className="user-table-card">
            <div className="user-table-heading">
              <h2>{editingId === null ? "Add Designation" : "Edit Designation"}</h2>
            </div>
            <form onSubmit={submit}>
              <div className="user-form-grid">
                <div className="user-form-field">
                  <label htmlFor="designation-role">Level/Role <span>*</span></label>
                  <select
                    id="designation-role"
                    required
                    value={form.roleId}
                    onChange={(event) => setForm((current) => ({ ...current, roleId: event.target.value }))}
                  >
                    <option value="">Select role</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>{role.upm_name}</option>
                    ))}
                  </select>
                </div>
                <div className="user-form-field">
                  <label htmlFor="designation-name">Designation <span>*</span></label>
                  <input
                    id="designation-name"
                    required
                    minLength={2}
                    maxLength={50}
                    value={form.designation_name}
                    onChange={(event) => setForm((current) => ({ ...current, designation_name: event.target.value }))}
                    placeholder="Enter designation"
                  />
                </div>
                <div className="user-form-field">
                  <label htmlFor="designation-status">Status</label>
                  <select
                    id="designation-status"
                    value={form.designation_status}
                    onChange={(event) => setForm((current) => ({ ...current, designation_status: event.target.value }))}
                  >
                    <option value="1">Active</option>
                    <option value="0">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="user-form-actions">
                <Button type="submit" loading={saving} disabled={saving}>Submit</Button>
                <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </form>
          </section>
        )}

        <section className="user-table-card">
          {loading ? (
            <div className="user-loading" role="status">Loading designations...</div>
          ) : visibleRecords.length === 0 ? (
            <div className="user-empty">No designations found.</div>
          ) : (
            <div className="user-table-wrap">
              <table className="user-table">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Level/Role</th>
                    <th>Designation</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRecords.map((record, index) => (
                    <tr key={record.designation_id}>
                      <td>{(page - 1) * 10 + index + 1}</td>
                      <td>{record.role_name || "—"}</td>
                      <td>{record.designation_name || "—"}</td>
                      <td>{record.designation_status === 1 ? "Active" : "Inactive"}</td>
                      <td>
                        <Button type="button" variant="secondary" onClick={() => openEdit(record)}>Edit</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="user-pagination">
            <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span>Page {page} of {totalPages}</span>
            <Button type="button" variant="secondary" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
          </div>
        </section>
      </div>
    </ModulePageLayout>
  );
}
