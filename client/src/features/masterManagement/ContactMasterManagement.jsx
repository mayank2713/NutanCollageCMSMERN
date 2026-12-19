import { useCallback, useEffect, useMemo, useState } from "react";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import Button from "../../components/common/Button";
import {
  createMasterRecord,
  deleteMasterRecord,
  fetchMasterRecords,
  permanentlyDeleteMasterRecord,
  restoreMasterRecord,
  updateMasterRecord,
} from "../../services/masterManagementService";
import "../../styles/user-management.css";

const MASTER_CONFIG = {
  locations: {
    title: "Manage Location",
    singular: "Location",
    hiField: "location_name_hi",
    enField: "location_name_en",
    statusField: "status",
    maxLength: 100,
    emptyMessage: "No locations found.",
  },
  "contact-categories": {
    title: "Contact Category",
    singular: "Contact Category",
    hiField: "category_hi",
    enField: "category_en",
    statusField: "cat_status",
    maxLength: 100,
    emptyMessage: "No contact categories found.",
  },
  "contact-designations": {
    title: "Contact Designation",
    singular: "Contact Designation",
    hiField: "designation_hi",
    enField: "designation_en",
    statusField: "status",
    maxLength: 100,
    emptyMessage: "No contact designations found.",
  },
  "master-designations": {
    title: "Designation",
    singular: "Designation",
    hiField: "designation_name",
    enField: null,
    statusField: "designation_status",
    maxLength: 50,
    emptyMessage: "No designations found.",
  },
};

const getRecordId = (type, row) => {
  if (type === "locations") return row.id;
  if (type === "contact-categories") return row.cat_id;
  if (type === "master-designations") return row.designation_id;
  return row.d_id;
};

const emptyForm = {
  nameHi: "",
  nameEn: "",
  status: "",
  categoryId: "",
  roleId: "",
};

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("en-IN");
}

export default function ContactMasterManagement({ type }) {
  const config = MASTER_CONFIG[type] || MASTER_CONFIG.locations;
  const [records, setRecords] = useState([]);
  const [categories, setCategories] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState({ canSetStatus: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [showRecycle, setShowRecycle] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const pageSize = 10;

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetchMasterRecords(type, showRecycle);
      setRecords(response.data?.data || []);
      setCategories(response.data?.categories || []);
      setRoles(response.data?.roles || []);
      setPermissions(response.data?.permissions || { canSetStatus: false });
    } catch (requestError) {
      setRecords([]);
      setCategories([]);
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          `Unable to load ${config.title.toLowerCase()}.`
      );
    } finally {
      setLoading(false);
    }
  }, [config.title, showRecycle, type]);

  useEffect(() => {
    void Promise.resolve().then(loadRecords);
  }, [loadRecords]);

  const visibleRecords = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return records.filter((record) => {
      const matchesSearch = !term || [
        record[config.hiField],
        config.enField ? record[config.enField] : null,
        record.category_hi,
        record.category_en,
        record.role_name,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLocaleLowerCase().includes(term));
      const matchesRole = type !== "master-designations"
        || !roleFilter
        || String(record.upm_id) === String(roleFilter);
      const matchesStatus = type !== "master-designations"
        || !statusFilter
        || String(record[config.statusField]) === String(statusFilter);
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [config.enField, config.hiField, config.statusField, records, roleFilter, search, statusFilter, type]);
  const pageCount = Math.max(1, Math.ceil(visibleRecords.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const startRecord = visibleRecords.length
    ? (currentPage - 1) * pageSize + 1
    : 0;
  const endRecord = Math.min(currentPage * pageSize, visibleRecords.length);
  const pagedRecords = visibleRecords.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const beginAdd = () => {
    setNotice("");
    setError("");
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const beginEdit = (record) => {
    setNotice("");
    setError("");
    setEditingId(getRecordId(type, record));
    setForm({
      nameHi: record[config.hiField] || "",
      nameEn: record[config.enField] || "",
      status: String(Number(record[config.statusField]) === 1 ? 1 : 0),
      categoryId: String(record.cat_id || ""),
      roleId: String(record.upm_id || ""),
    });
    setShowForm(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      ...(type === "master-designations"
        ? {
            roleId: form.roleId,
            designation_name: form.nameHi,
          }
        : {
            [config.hiField]: form.nameHi,
            ...(config.enField ? { [config.enField]: form.nameEn } : {}),
          }),
    };
    if (type === "contact-designations") payload.cat_id = form.categoryId;
    if (type === "master-designations") payload.designation_status = form.status;
    if (permissions.canSetStatus) payload.status = form.status;

    try {
      if (editingId === null) {
        await createMasterRecord(type, payload);
        setNotice(`${config.singular} added successfully.`);
      } else {
        await updateMasterRecord(type, editingId, payload);
        setNotice(`${config.singular} updated successfully.`);
      }
      setPage(1);
      resetForm();
      await loadRecords();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          `Unable to save ${config.singular.toLowerCase()}.`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (record) => {
    const id = getRecordId(type, record);
    if (!window.confirm(`Move this ${config.singular.toLowerCase()} to Recycle Bin?`)) {
      return;
    }

    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await deleteMasterRecord(type, id);
      setNotice(`${config.singular} moved to Recycle Bin.`);
      await loadRecords();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          `Unable to delete ${config.singular.toLowerCase()}.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (record) => {
    const id = getRecordId(type, record);
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await restoreMasterRecord(type, id);
      setNotice(`${config.singular} restored successfully.`);
      await loadRecords();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          `Unable to restore ${config.singular.toLowerCase()}.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handlePermanentDelete = async (record) => {
    const id = getRecordId(type, record);
    if (!window.confirm("Permanently delete this record? This cannot be undone.")) {
      return;
    }

    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await permanentlyDeleteMasterRecord(type, id);
      setNotice(`${config.singular} permanently deleted.`);
      await loadRecords();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to permanently delete this record."
      );
    } finally {
      setBusyId(null);
    }
  };

  if (!config) {
    return <ModulePageLayout><p role="alert">Unknown contact master.</p></ModulePageLayout>;
  }

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <ModulePageHeader
          title={showRecycle ? `${config.title} — Recycle Bin` : config.title}
          description={
            type === "contact-designations"
              ? "Manage bilingual designations and their contact categories."
              : `Manage bilingual ${config.singular.toLowerCase()} records.`
          }
          actions={
            <>
              {!showRecycle && (
                <Button type="button" onClick={beginAdd}>
                  Add {config.singular}
                </Button>
              )}
              {type !== "master-designations" && <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  resetForm();
                  setShowRecycle((value) => !value);
                  setPage(1);
                  setNotice("");
                  setError("");
                }}
              >
                {showRecycle ? "Back to List" : "Recycle Bin"}
              </Button>}
            </>
          }
        />

        {error && <div className="user-alert user-alert-error" role="alert">{error}</div>}
        {notice && <div className="user-alert user-alert-success" role="status">{notice}</div>}

        {showForm && !showRecycle && (
          <section className="user-form-card">
            <div className="user-form-heading">
              <div>
                <h2>{editingId === null ? `Add ${config.singular}` : `Edit ${config.singular}`}</h2>
                <p>{type === "master-designations" ? "Select a level/role and enter the designation name." : "Hindi and English names are both required."}</p>
              </div>
              <button
                type="button"
                className="user-form-close"
                aria-label="Close form"
                disabled={saving}
                onClick={resetForm}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="user-form-grid">
                {type === "master-designations" && (
                  <div className="user-form-field">
                    <label htmlFor="master-role">Level/Role <span>*</span></label>
                    <select
                      id="master-role"
                      required
                      value={form.roleId}
                      disabled={saving}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, roleId: event.target.value }))
                      }
                    >
                      <option value="">-- Select Level/Role --</option>
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>{role.upm_name}</option>
                      ))}
                    </select>
                  </div>
                )}
                {type === "master-designations" && (
                  <div className="user-form-field">
                    <label htmlFor="master-name">Designation <span>*</span></label>
                    <input
                      id="master-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={50}
                      value={form.nameHi}
                      disabled={saving}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, nameHi: event.target.value }))
                      }
                    />
                  </div>
                )}
                {type === "contact-designations" && (
                  <div className="user-form-field">
                    <label htmlFor="master-category">Category <span>*</span></label>
                    <select
                      id="master-category"
                      required
                      value={form.categoryId}
                      disabled={saving || categories.length === 0}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          categoryId: event.target.value,
                        }))
                      }
                    >
                      <option value="">-- Select Category --</option>
                      {categories.map((category) => (
                        <option key={category.cat_id} value={category.cat_id}>
                          {category.category_en}
                          {category.category_hi ? ` / ${category.category_hi}` : ""}
                        </option>
                      ))}
                    </select>
                    {categories.length === 0 && (
                      <small>No active contact categories are available.</small>
                    )}
                  </div>
                )}

                {type !== "master-designations" && <div className="user-form-field">
                  <label htmlFor="master-name-hi">Name (Hindi) <span>*</span></label>
                  <input
                    id="master-name-hi"
                    type="text"
                    lang="hi"
                    required
                    minLength={2}
                    maxLength={config.maxLength}
                    value={form.nameHi}
                    disabled={saving}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, nameHi: event.target.value }))
                    }
                  />
                </div>}

                {config.enField && <div className="user-form-field">
                  <label htmlFor="master-name-en">Name (English) <span>*</span></label>
                  <input
                    id="master-name-en"
                    type="text"
                    required
                    minLength={2}
                    maxLength={config.maxLength}
                    value={form.nameEn}
                    disabled={saving}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, nameEn: event.target.value }))
                    }
                  />
                </div>}

                {permissions.canSetStatus && (
                  <div className="user-form-field">
                    <label htmlFor="master-status">Status <span>*</span></label>
                    <select
                      id="master-status"
                      required
                      value={form.status}
                      disabled={saving}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, status: event.target.value }))
                      }
                    >
                      <option value="">-- Select Status --</option>
                      {type === "master-designations" ? (
                        <>
                          <option value="1">Active</option>
                          <option value="0">InActive</option>
                        </>
                      ) : (
                        <>
                          <option value="1">Publish</option>
                          <option value="0">Pending</option>
                        </>
                      )}
                    </select>
                  </div>
                )}
              </div>
              {type === "contact-designations" && categories.length === 0 && (
                <p className="user-alert user-alert-error" role="alert">
                  Add or publish a contact category before creating a designation.
                </p>
              )}
              {!permissions.canSetStatus && (
                <p className="user-form-hint">
                  {type === "master-designations"
                    ? "New records remain inactive. Only Super Admin and Admin can change status."
                    : "New records remain pending. Only Super Admin and Admin can change status."}
                </p>
              )}
              <div className="user-form-actions">
                <Button
                  type="submit"
                  loading={saving}
                  disabled={saving || (type === "contact-designations" && categories.length === 0)}
                >
                  {editingId === null ? "Submit" : "Save Changes"}
                </Button>
                <Button type="button" variant="secondary" disabled={saving} onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </section>
        )}

        <section className="user-table-card">
          <div className="user-table-heading">
            <div>
              <h2>{showRecycle ? "Deleted Records" : `${config.title} List`}</h2>
              <p>{visibleRecords.length} record(s) shown</p>
            </div>
            <div className="user-form-field master-search">
              <label htmlFor="master-search">Search</label>
              <input
                id="master-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={`Search ${config.singular.toLowerCase()}s`}
              />
            </div>
            {type === "master-designations" && (
              <>
                <div className="user-form-field master-search">
                  <label htmlFor="master-role-filter">Level/Role</label>
                  <select
                    id="master-role-filter"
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
                <div className="user-form-field master-search">
                  <label htmlFor="master-status-filter">Status</label>
                  <select
                    id="master-status-filter"
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="">All statuses</option>
                    <option value="1">Active</option>
                    <option value="0">InActive</option>
                  </select>
                </div>
              </>
            )}
          </div>

          {loading ? (
            <div className="user-loading" role="status">Loading records...</div>
          ) : visibleRecords.length === 0 ? (
            <div className="user-empty">
              <h3>{config.emptyMessage}</h3>
              <p>{showRecycle ? "There are no deleted records." : "Add a record to get started."}</p>
            </div>
          ) : (
            <div className="user-table-wrapper">
              <table className="user-table master-table">
                <thead>
                  <tr>
                    <th>S.No.</th>
                    {type === "contact-designations" && <th>Category</th>}
                    {type === "master-designations" && <th>Level/Role</th>}
                    {type === "master-designations"
                      ? <th>Designation</th>
                      : (
                          <>
                            <th>Name (Hindi)</th>
                            <th>Name (English)</th>
                          </>
                        )}
                    <th>{showRecycle ? "Deleted" : "Status"}</th>
                    <th>Last Modified By</th>
                    <th>Last Modified Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRecords.map((record, index) => {
                    const id = getRecordId(type, record);
                    const isPublished = Number(record[config.statusField]) === 1;
                    return (
                      <tr key={id}>
                        <td>{startRecord + index}</td>
                        {type === "contact-designations" && (
                          <td>{record.category_en || "—"}</td>
                        )}
                        {type === "master-designations" && (
                          <td>{record.role_name || "—"}</td>
                        )}
                        {type === "master-designations" ? (
                          <td>{record.designation_name || "—"}</td>
                        ) : (
                          <>
                            <td>{record[config.hiField] || "—"}</td>
                            {config.enField && <td>{record[config.enField] || "—"}</td>}
                          </>
                        )}
                        <td>
                          <span className={`user-status ${showRecycle ? "user-status-inactive" : isPublished ? "user-status-active" : "user-status-inactive"}`}>
                            {showRecycle
                              ? "Deleted"
                              : type === "master-designations"
                                ? isPublished ? "Active" : "Inactive"
                                : isPublished ? "Published" : "Pending"}
                          </span>
                        </td>
                        <td>{record.last_modified_by || "—"}</td>
                        <td>{formatDate(record.last_modified_date)}</td>
                        <td>
                          <div className="master-row-actions">
                            {showRecycle ? (
                              <>
                                <Button
                                  type="button"
                                  size="small"
                                  variant="secondary"
                                  disabled={busyId === id}
                                  onClick={() => void handleRestore(record)}
                                >
                                  Restore
                                </Button>
                                <Button
                                  type="button"
                                  size="small"
                                  variant="danger"
                                  disabled={busyId === id}
                                  onClick={() => void handlePermanentDelete(record)}
                                >
                                  Delete Permanently
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  size="small"
                                  variant="secondary"
                                  disabled={busyId === id}
                                  onClick={() => beginEdit(record)}
                                >
                                  Edit
                                </Button>
                                {type !== "master-designations" && <Button
                                  type="button"
                                  size="small"
                                  variant="danger"
                                  disabled={busyId === id}
                                  onClick={() => void handleDelete(record)}
                                >
                                  Delete
                                </Button>}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {!loading && pageCount > 1 && (
            <div className="cms-pagination">
              <div className="cms-pagination-info">
                Showing <strong>{startRecord}</strong> to{" "}
                <strong>{endRecord}</strong> of{" "}
                <strong>{visibleRecords.length}</strong> records
              </div>
              <div className="cms-pagination-controls">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
                >
                  Previous
                </button>
                <span aria-current="page">{currentPage} / {pageCount}</span>
                <button
                  type="button"
                  disabled={currentPage >= pageCount}
                  onClick={() => setPage(Math.min(pageCount, currentPage + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </ModulePageLayout>
  );
}
