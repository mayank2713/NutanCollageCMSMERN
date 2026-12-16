
import React, {
  useCallback,
  useEffect,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import ModulePageLayout from "../../components/common/ModulePageLayout";
import Button from "../../components/common/Button";

import { fetchRoles } from "../../services/roleService";

import "../../styles/role-management.css";

const PAGE_SIZE = 10;

const RoleManagement = () => {
  const navigate = useNavigate();

  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetchRoles();

      const roleData =
        response.data?.roles ??
        response.roles ??
        response.data ??
        [];

      setRoles(Array.isArray(roleData) ? roleData : []);
    } catch (err) {
      console.error("Role loading error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load roles."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);

  const totalPages = Math.max(
    1,
    Math.ceil(roles.length / PAGE_SIZE)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const paginatedRoles = roles.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const startRecord =
    roles.length === 0 ? 0 : startIndex + 1;

  const endRecord = Math.min(
    startIndex + PAGE_SIZE,
    roles.length
  );

  const handleAddRole = () => {
    navigate("/admin/roles/new");
  };

  const handleEditRole = (role) => {
    const roleId = role.upm_id ?? role.id;

    navigate(`/admin/roles/${roleId}/edit`);
  };

  const getRoleId = (role) =>
    role.upm_id ?? role.id ?? role._id;

  const getStatus = (role) =>
    Number(role.isdelete ?? 0) === 0
      ? "Active"
      : "Inactive";

  const formatDate = (dateValue) => {
    if (!dateValue) return "—";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return dateValue;
    }

    return date.toLocaleString("en-IN");
  };

  return (
    <ModulePageLayout>
      <div className="role-management-page">
        <div className="role-management-header">
          <div className="role-management-title">
            <h1>Role Management</h1>
            <p>
              Manage roles and their assigned menu privileges.
            </p>
          </div>

          <div className="role-management-actions">
            <Button
              variant="secondary"
              onClick={loadRoles}
              disabled={loading}
            >
              Refresh
            </Button>

            <Button
              variant="primary"
              onClick={handleAddRole}
            >
              + Add Role
            </Button>
          </div>
        </div>

        {error && (
          <div className="role-alert role-alert-error">
            {error}
          </div>
        )}

        <div className="role-table-card">
          <div className="role-table-heading">
            <div>
              <h2>Roles</h2>
              <p>{roles.length} role(s) found</p>
            </div>
          </div>

          {loading ? (
            <div className="role-loading">
              Loading roles...
            </div>
          ) : roles.length === 0 ? (
            <div className="role-empty">
              <h3>No roles found</h3>
              <p>Create a role to get started.</p>

              <Button
                variant="primary"
                onClick={handleAddRole}
              >
                Add Role
              </Button>
            </div>
          ) : (
            <>
              <div className="role-table-wrapper">
                <table className="role-table">
                  <thead>
                    <tr>
                      <th>S.No.</th>
                      <th>Role Name</th>
                      <th>Description</th>
                      <th>Status</th>
                      <th>IP Address</th>
                      <th>Last Modified By</th>
                      <th>Last Modified Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {paginatedRoles.map((role, index) => (
                      <tr key={getRoleId(role)}>
                        <td>{startIndex + index + 1}</td>

                        <td className="role-name-cell">
                          {role.upm_name || "—"}
                        </td>

                        <td className="role-description-cell">
                          {role.upm_description || "—"}
                        </td>

                        <td>
                          <span
                            className={`role-status ${
                              Number(role.isdelete ?? 0) === 0
                                ? "role-status-active"
                                : "role-status-inactive"
                            }`}
                          >
                            {getStatus(role)}
                          </span>
                        </td>

                        <td>
                          {role.remote_address || "—"}
                        </td>

                        <td>
                          {role.updated_by ??
                            role.created_by ??
                            "—"}
                        </td>

                        <td>
                          {formatDate(
                            role.updated_date ??
                              role.created_date
                          )}
                        </td>

                        <td>
                          <button
                            type="button"
                            className="role-edit-btn"
                            onClick={() => handleEditRole(role)}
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
                  <strong>{roles.length}</strong> records
                </div>

                <div className="cms-pagination-controls">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((page) => page - 1)
                    }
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
                      className={
                        currentPage === page ? "active" : ""
                      }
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
                    onClick={() =>
                      setCurrentPage((page) => page + 1)
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </ModulePageLayout>
  );
};

export default RoleManagement;
