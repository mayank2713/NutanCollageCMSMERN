
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import ModulePageLayout from "../../components/common/ModulePageLayout";
import Button from "../../components/common/Button";

import {
  fetchUsers,
  exportUsersToExcel,
  fetchUserHistory,
  fetchDesignations,
  fetchDepartments,
  fetchActivePrivilege,
} from "../../services/userService";

import { fetchRoles } from "../../services/roleService";
import api from "../../services/api";

import "../../styles/user-management.css";

const PAGE_SIZE = 100;

const ROLE_FALLBACKS = {
  1: [
    { id: 2, name: "Administrator" },
    { id: 3, name: "CMS User" },
  ],
  2: [
    { id: 3, name: "CMS User" },
    { id: 4, name: "Department" },
    { id: 5, name: "CMO" },
    { id: 6, name: "CS" },
  ],
};

const INITIAL_FORM = {
  fname: "",
  lname: "",
  email: "",
  mob: "",
  pid: "",
  designation: "",
  eid: "",
  department: "",
};

const UserManagement = () => {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [currentRoleId, setCurrentRoleId] = useState(null);

  const [roleId, setRoleId] = useState("");
  const [status, setStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    perPage: PAGE_SIZE,
    totalRecords: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

  const [designations, setDesignations] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [designationLoading, setDesignationLoading] = useState(false);
  const [departmentLoading, setDepartmentLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [formError, setFormError] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState(null);

  const [historyUser, setHistoryUser] = useState(null);
  const [historyRecords, setHistoryRecords] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const loadRoles = useCallback(async () => {
    try {
      const response = await fetchRoles();

      const roleData =
        response?.data?.roles ??
        response?.roles ??
        response?.data ??
        [];

      if (Array.isArray(roleData) && roleData.length) {
        setRoles(roleData);
      }
    } catch (err) {
      console.error("User role loading error:", err);
    }
  }, []);

  const loadCurrentPrivilege = useCallback(async () => {
    try {
      const privilege = await fetchActivePrivilege();
      const activeRoleId = Number(privilege?.role_id);

      if (Number.isInteger(activeRoleId) && activeRoleId > 0) {
        setCurrentRoleId(activeRoleId);

        setRoles((previous) => {
          if (previous.length) return previous;

          return (ROLE_FALLBACKS[activeRoleId] || []).map((role) => ({
            id: role.id,
            upm_id: role.id,
            upm_name: role.name,
          }));
        });
      }
    } catch (err) {
      console.error("Active privilege loading error:", err);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetchUsers({
        roleId,
        status,
        page: currentPage,
      });

      setUsers(Array.isArray(response?.data) ? response.data : []);

      setPagination(
        response?.pagination || {
          currentPage: 1,
          perPage: PAGE_SIZE,
          totalRecords: 0,
          totalPages: 0,
        }
      );
    } catch (err) {
      console.error("User loading error:", err);
      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load users."
      );
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [roleId, status, currentPage]);

  useEffect(() => {
    loadRoles();
    loadCurrentPrivilege();
  }, [loadRoles, loadCurrentPrivilege]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (!showAddForm || !form.pid) {
      setDesignations([]);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setDesignationLoading(true);

      try {
        const response = await fetchDesignations(form.pid);
        const data = response?.data;

        if (!response?.success || !Array.isArray(data)) {
          throw new Error(
            response?.message || "Invalid designation response."
          );
        }

        if (!cancelled) setDesignations(data);
      } catch (err) {
        console.error("Designation loading error:", err);

        if (!cancelled) {
          setDesignations([]);
          setFormError(
            err.response?.data?.message ||
            "Unable to load designations."
          );
        }
      } finally {
        if (!cancelled) setDesignationLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [form.pid, showAddForm]);

  useEffect(() => {
    if (!showAddForm || Number(form.pid) !== 4) {
      setDepartments([]);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setDepartmentLoading(true);

      try {
        const response = await fetchDepartments();

        const data =
          response?.data?.data ??
          response?.data ??
          response;

        if (!Array.isArray(data)) {
          throw new Error("Invalid department response.");
        }

        if (!cancelled) setDepartments(data);
      } catch (err) {
        console.error("Department loading error:", err);

        if (!cancelled) {
          setDepartments([]);
          setFormError(
            err.response?.data?.message ||
            "Unable to load departments."
          );
        }
      } finally {
        if (!cancelled) setDepartmentLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [form.pid, showAddForm]);

  const getRoleId = (role) =>
    Number(role.upm_id ?? role.id);

  const visibleRoles = roles.filter((role) => {
    const allowed = ROLE_FALLBACKS[currentRoleId];

    if (!allowed) return true;

    return allowed.some((item) => item.id === getRoleId(role));
  });

  const handleSearch = () => {
    setCurrentPage(1);

    if (currentPage === 1) loadUsers();
  };

  const handleClear = () => {
    setRoleId("");
    setStatus("");
    setCurrentPage(1);
  };

    const handleExportExcel = async () => {
    setExporting(true);

    try {
      const blob = await exportUsersToExcel({
        roleId,
        status,
      });

      const downloadUrl = window.URL.createObjectURL(
        new Blob([blob], {
          type: "application/vnd.ms-excel;charset=utf-8;",
        })
      );

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = "User-Data.xls";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error("User Excel export error:", err);

      setError(
        err.response?.data?.message ||
        "Failed to export users. Please try again."
      );
    } finally {
      setExporting(false);
    }
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "pid"
        ? {
            designation: "",
            department: "",
          }
        : {}),
    }));

    setFormError("");
    setCreatedCredentials(null);
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setDesignations([]);
    setDepartments([]);
    setFormError("");
  };

  const openAddForm = () => {
    resetForm();
    setSuccess("");
    setCreatedCredentials(null);
    setShowAddForm(true);
    setHistoryUser(null);
  };

  const closeAddForm = () => {
    if (saving) return;

    setShowAddForm(false);
    resetForm();
  };

  const handleEditUser = (user) => {
    setHistoryUser(null);
    navigate(`/admin/users/${user.admin_id}/edit`);
  };

  const handleCreateUser = async (event) => {
    event.preventDefault();

    setFormError("");
    setSuccess("");
    setCreatedCredentials(null);

    if (!form.fname.trim() || !form.lname.trim()) {
      setFormError("Please enter the first name and last name.");
      return;
    }

    if (!form.email.trim() || !form.mob.trim()) {
      setFormError("Email and mobile number are required.");
      return;
    }

    if (!form.pid || !form.designation) {
      setFormError("Please select a role and designation.");
      return;
    }

    if (Number(form.pid) === 4 && !form.department) {
      setFormError("Please select a department.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        fname: form.fname.trim(),
        lname: form.lname.trim(),
        email: form.email.trim(),
        mob: form.mob.trim(),
        pid: Number(form.pid),
        designation: Number(form.designation),
        eid: form.eid.trim(),
        ...(Number(form.pid) === 4
          ? { department: Number(form.department) }
          : {}),
      };

      const response = await api.post("/users", payload);
      const result = response.data;

      if (!result?.success) {
        throw new Error(
          result?.message || "Unable to create user."
        );
      }

      setSuccess(
        result.message || "User account created successfully."
      );

      setCreatedCredentials(result.data || null);
      resetForm();
      setShowAddForm(false);

      await loadUsers();
    } catch (err) {
      console.error("User creation error:", err);

      setFormError(
        err.response?.data?.message ||
        err.message ||
        "Failed to create user."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleViewHistory = async (user) => {
    setHistoryUser(user);
    setHistoryRecords([]);
    setHistoryError("");
    setHistoryLoading(true);

    try {
      const response = await fetchUserHistory(user.admin_id);
      const records = response?.data ?? response;

      if (!Array.isArray(records)) {
        throw new Error("Invalid history response.");
      }

      setHistoryRecords(records);
    } catch (err) {
      console.error("User history loading error:", err);

      setHistoryError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load user history."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const closeHistory = () => {
    setHistoryUser(null);
    setHistoryRecords([]);
    setHistoryError("");
  };

  const getUserName = (user) =>
    [user.admin_fname, user.admin_lname]
      .filter(Boolean)
      .join(" ") || "—";

  const getModifiedBy = (user) =>
    user.edited_name || user.admin_name || "—";

  const getModifiedDate = (user) => {
    const value = user.admin_edit_date || user.admin_add_date;

    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString("en-IN");
  };

  const getStatus = (user) =>
    Number(user.admin_status) === 1 ? "Active" : "Inactive";

  const formatHistoryName = (record) =>
    [record.fname, record.lname]
      .filter(Boolean)
      .map((part) =>
        String(part)
          .toLowerCase()
          .replace(/\b\w/g, (char) => char.toUpperCase())
      )
      .join(" ") || "—";

  const formatHistoryDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString("en-IN");
  };

  const getHistoryModifiedDate = (record) =>
    formatHistoryDate(record.update_date || record.created_date);

  const startRecord =
    pagination.totalRecords === 0
      ? 0
      : (currentPage - 1) * PAGE_SIZE + 1;

  const endRecord = Math.min(
    currentPage * PAGE_SIZE,
    pagination.totalRecords
  );

  const totalPages = Math.max(
    1,
    pagination.totalPages || 1
  );

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <div className="user-management-header">
          <div className="user-management-title">
            <h1>User Management</h1>
            <p>Manage administrator accounts and user details.</p>
          </div>

          <div className="user-management-actions">
            <Button variant="primary" onClick={openAddForm}>
              Add User
            </Button>

            <Button
              variant="secondary"
              onClick={loadUsers}
              disabled={loading}
            >
              Refresh
            </Button>
          </div>
        </div>

        {error && (
          <div className="user-alert user-alert-error">
            {error}
          </div>
        )}

        {success && (
          <div className="user-alert user-alert-success">
            {success}
          </div>
        )}

        {createdCredentials && (
          <div className="user-alert user-alert-success">
            <strong>User account created.</strong>

            <div>
              User ID: {createdCredentials.admin_id}
            </div>

            {createdCredentials.admin_username && (
              <div>
                User Code: {createdCredentials.admin_username}
              </div>
            )}

            {createdCredentials.temporaryPassword && (
              <div>
                Temporary Password:{" "}
                <strong>
                  {createdCredentials.temporaryPassword}
                </strong>
              </div>
            )}

            <p>Store the temporary credentials securely.</p>
          </div>
        )}

        {showAddForm && (
          <div className="user-form-card">
            <div className="user-form-heading">
              <div>
                <h2>Add User</h2>
                <p>
                  Enter the new user's account and employment details.
                </p>
              </div>

              <button
                type="button"
                className="user-form-close"
                onClick={closeAddForm}
                disabled={saving}
                aria-label="Close user form"
              >
                ×
              </button>
            </div>

            {formError && (
              <div className="user-alert user-alert-error">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateUser}>
              <div className="user-form-grid">
                <div className="user-form-field">
                  <label htmlFor="user-fname">
                    First Name <span>*</span>
                  </label>
                  <input
                    id="user-fname"
                    name="fname"
                    type="text"
                    value={form.fname}
                    onChange={handleFormChange}
                    maxLength={60}
                    required
                    autoComplete="given-name"
                  />
                </div>

                <div className="user-form-field">
                  <label htmlFor="user-lname">
                    Last Name <span>*</span>
                  </label>
                  <input
                    id="user-lname"
                    name="lname"
                    type="text"
                    value={form.lname}
                    onChange={handleFormChange}
                    maxLength={60}
                    required
                    autoComplete="family-name"
                  />
                </div>

                <div className="user-form-field">
                  <label htmlFor="user-email">
                    Email Address <span>*</span>
                  </label>
                  <input
                    id="user-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleFormChange}
                    maxLength={60}
                    required
                    autoComplete="email"
                  />
                </div>

                <div className="user-form-field">
                  <label htmlFor="user-mobile">
                    Mobile Number <span>*</span>
                  </label>
                  <input
                    id="user-mobile"
                    name="mob"
                    type="tel"
                    value={form.mob}
                    onChange={handleFormChange}
                    maxLength={10}
                    pattern="[0-9]{10}"
                    inputMode="numeric"
                    required
                    autoComplete="tel"
                  />
                </div>

                <div className="user-form-field">
                  <label htmlFor="user-role">
                    User Level / Role <span>*</span>
                  </label>
                  <select
                    id="user-role"
                    name="pid"
                    value={form.pid}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="">Select Role</option>

                    {visibleRoles.map((role) => {
                      const id = getRoleId(role);

                      return (
                        <option key={id} value={id}>
                          {role.upm_name ||
                            role.role_name ||
                            "Unnamed Role"}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="user-form-field">
                  <label htmlFor="user-designation">
                    Designation <span>*</span>
                  </label>
                  <select
                    id="user-designation"
                    name="designation"
                    value={form.designation}
                    onChange={handleFormChange}
                    disabled={!form.pid || designationLoading}
                    required
                  >
                    <option value="">
                      {designationLoading
                        ? "Loading designations..."
                        : "Select Designation"}
                    </option>

                    {designations.map((item) => (
                      <option
                        key={item.designation_id}
                        value={item.designation_id}
                      >
                        {item.designation_name}
                      </option>
                    ))}
                  </select>
                </div>

                {Number(form.pid) === 4 && (
                  <div className="user-form-field">
                    <label htmlFor="user-department">
                      Department <span>*</span>
                    </label>
                    <select
                      id="user-department"
                      name="department"
                      value={form.department}
                      onChange={handleFormChange}
                      disabled={departmentLoading}
                      required
                    >
                      <option value="">
                        {departmentLoading
                          ? "Loading departments..."
                          : "Select Department"}
                      </option>

                      {departments.map((department) => (
                        <option
                          key={department.department_id}
                          value={department.department_id}
                        >
                          {department.department_name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="user-form-field">
                  <label htmlFor="user-employee-id">
                    Employee ID
                  </label>
                  <input
                    id="user-employee-id"
                    name="eid"
                    type="text"
                    value={form.eid}
                    onChange={handleFormChange}
                    maxLength={60}
                  />
                </div>
              </div>

              <div className="user-form-actions">
                <Button
                  variant="primary"
                  disabled={
                    saving ||
                    designationLoading ||
                    departmentLoading
                  }
                >
                  {saving ? "Creating User..." : "Save User"}
                </Button>

                <Button
                  variant="secondary"
                  type="button"
                  onClick={closeAddForm}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}

        <div className="user-filter-card">
          <div className="user-filter-heading">
            <h2>Search Users</h2>
          </div>

          <div className="user-filter-fields">
            <div className="user-filter-field">
              <label htmlFor="user-role-filter">Role</label>
              <select
                id="user-role-filter"
                value={roleId}
                onChange={(event) => setRoleId(event.target.value)}
              >
                <option value="">All Roles</option>

                {visibleRoles.map((role) => {
                  const id = getRoleId(role);

                  return (
                    <option key={id} value={id}>
                      {role.upm_name || "Unnamed Role"}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="user-filter-field">
              <label htmlFor="user-status-filter">Status</label>
              <select
                id="user-status-filter"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">All Status</option>
                <option value="1">Active</option>
                <option value="0">Inactive</option>
              </select>
            </div>

            <div className="user-filter-buttons">
              <Button
                variant="primary"
                onClick={handleSearch}
                disabled={loading}
              >
                Search
              </Button>

              <Button
                variant="secondary"
                onClick={handleClear}
                disabled={loading}
              >
                Clear
              </Button>
              <Button
              variant="primary"
              type="button"
              onClick={handleExportExcel}
              disabled={exporting || loading}
              >
              {exporting ? "Exporting..." : "Export to Excel"}
              </Button>
            </div>
          </div>
        </div>

        <div className="user-table-card">
          <div className="user-table-heading">
            <div>
              <h2>User List</h2>
              <p>{pagination.totalRecords} user(s) found</p>
            </div>
          </div>

          {loading ? (
            <div className="user-loading">Loading users...</div>
          ) : users.length === 0 ? (
            <div className="user-empty">
              <h3>No users found</h3>
              <p>No user records match the selected filters.</p>
            </div>
          ) : (
            <>
              <div className="user-table-wrapper">
                <table className="user-table">
                  <thead>
                    <tr>
                      <th>S.No.</th>
                      <th>Name</th>
                      <th>Designation</th>
                      <th>User Code</th>
                      <th>Email</th>
                      <th>Mobile</th>
                      <th>User Level / Role</th>
                      <th>Last Modified By</th>
                      <th>Last Modified Date</th>
                      <th>Status</th>
                      <th>History</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {users.map((user, index) => (
                      <tr key={user.admin_id}>
                        <td>
                          {(currentPage - 1) * PAGE_SIZE + index + 1}
                        </td>

                        <td className="user-name-cell">
                          {getUserName(user)}
                        </td>

                        <td>{user.designation_name || "—"}</td>
                        <td>{user.admin_username || "—"}</td>
                        <td>{user.admin_email || "—"}</td>
                        <td>{user.admin_mobile || "—"}</td>
                        <td>{user.upm_name || "—"}</td>
                        <td>{getModifiedBy(user)}</td>
                        <td>{getModifiedDate(user)}</td>

                        <td>
                          <span
                            className={`user-status ${
                              Number(user.admin_status) === 1
                                ? "user-status-active"
                                : "user-status-inactive"
                            }`}
                          >
                            {getStatus(user)}
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="user-history-button"
                            onClick={() => handleViewHistory(user)}
                          >
                            View
                          </button>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="user-edit-button"
                            onClick={() => handleEditUser(user)}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="cms-pagination">
                <div className="cms-pagination-info">
                  Showing <strong>{startRecord}</strong> to{" "}
                  <strong>{endRecord}</strong> of{" "}
                  <strong>{pagination.totalRecords}</strong> records
                </div>

                <div className="cms-pagination-controls">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((page) => page - 1)}
                  >
                    Previous
                  </button>

                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1
                  ).map((page) => (
                    <button
                      type="button"
                      key={page}
                      className={currentPage === page ? "active" : ""}
                      aria-current={
                        currentPage === page ? "page" : undefined
                      }
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((page) => page + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {historyUser && (
          <div className="user-history-panel">
            <div className="user-history-heading">
              <div>
                <h2>
                  Transfer History — {getUserName(historyUser)}
                </h2>
                <p>User ID: {historyUser.admin_id}</p>
              </div>

              <button
                type="button"
                className="user-form-close"
                onClick={closeHistory}
                aria-label="Close history"
              >
                ×
              </button>
            </div>

            {historyLoading ? (
              <div className="user-loading">Loading history...</div>
            ) : historyError ? (
              <div className="user-alert user-alert-error">
                {historyError}
              </div>
            ) : historyRecords.length === 0 ? (
              <div className="user-empty">No history found.</div>
            ) : (
              <div className="user-table-wrapper">
                <table className="user-table">
                  <thead>
                    <tr>
                      <th>S.No.</th>
                      <th>Name</th>
                      <th>Designation</th>
                      <th>Email</th>
                      <th>Mobile</th>
                      <th>Remark</th>
                      <th>Transfer Date</th>
                      <th>Last Modified By</th>
                      <th>Last Modified Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {historyRecords.map((record, index) => (
                      <tr key={record.admin_user_history_id}>
                        <td>{index + 1}</td>
                        <td>{formatHistoryName(record)}</td>
                        <td>{record.designation_name || "—"}</td>
                        <td>{record.admin_email || "—"}</td>
                        <td>{record.admin_mobile || "—"}</td>
                        <td>{record.remark || "—"}</td>
                        <td>{formatHistoryDate(record.transfer_date)}</td>
                        <td>{record.updated_by_name || "—"}</td>
                        <td>{getHistoryModifiedDate(record)}</td>
                        <td>
                          {Number(record.status) === 1
                            ? "Active"
                            : "Inactive"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </ModulePageLayout>
  );
};

export default UserManagement;
