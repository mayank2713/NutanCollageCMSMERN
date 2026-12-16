import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import DataTable from "../../components/common/DataTable";
import Button from "../../components/common/Button";

import {
  fetchACLs,
  deleteACL,
} from "../../services/aclService";

import "../../styles/access-list.css";

function formatDate(date) {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "-";

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ACLManagement() {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const loadACLs = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetchACLs();
      setRecords(response.data || []);
    } catch (err) {
      console.error("ACL loading error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load User Access List."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadACLs();
  }, []);

  const handleDelete = async (row) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this User Access List record?"
    );

    if (!confirmed) return;

    setDeletingId(row.auth_id);
    setError("");

    try {
      await deleteACL(row.auth_id);
      await loadACLs();
    } catch (err) {
      console.error("ACL delete error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete ACL record."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const columns = [
    {
      label: "No.",
      render: (row, index) => index + 1,
    },
    {
      label: "Privilege",
      render: (row) => row.role?.upm_name || "-",
    },
    {
      label: "Title",
      render: (row) => {
        const title = row.module?.controller_title || "-";
        const controller = row.module?.controller_name;

        return controller && controller !== "#"
          ? `${title} (${controller})`
          : title;
      },
    },
    {
      label: "Access/Privilege",
      field: "auth_function",
    },
    {
      label: "IP Address",
      field: "remote_address",
    },
    {
      label: "Last Modified By",
      render: (row) =>
        Number(row.edit_by) > 0
          ? row.edited_name || "-"
          : row.admin_name || "-",
    },
    {
      label: "Last Modified Date",
      render: (row) =>
        formatDate(row.edit_date || row.added_date),
    },
    {
      label: "Status",
      render: (row) => (
        <span
          className={
            Number(row.status) === 1
              ? "access-list-status active"
              : "access-list-status inactive"
          }
        >
          {Number(row.status) === 1 ? "Publish" : "Pending"}
        </span>
      ),
    },
    {
      label: "Action",
      render: (row) => (
        <div className="access-list-actions">
          <Button
            size="small"
            variant="secondary"
            onClick={() =>
              navigate(`/admin/acl/${row.auth_id}/edit`)
            }
          >
            Edit
          </Button>

          <Button
            size="small"
            variant="danger"
            disabled={deletingId === row.auth_id}
            onClick={() => handleDelete(row)}
          >
            {deletingId === row.auth_id ? "Deleting..." : "Delete"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <ModulePageLayout>
      <ModulePageHeader
        title="User Access List"
        description="Manage role-based access to CMS modules and functions."
        actions={
          <Button
            variant="primary"
            onClick={() => navigate("/admin/acl/new")}
          >
            Add
          </Button>
        }
      />

      <div className="access-list-container">
        {error && (
          <div className="role-alert role-alert-error">
            {error}
            <Button
              size="small"
              variant="secondary"
              onClick={loadACLs}
            >
              Retry
            </Button>
          </div>
        )}

        <div className="acl-table">
  <DataTable
    columns={columns}
    data={records}
    loading={loading}
    emptyMessage="No User Access List records found."
    rowKey="auth_id"
  />
</div>
      </div>
    </ModulePageLayout>
  );
}

export default ACLManagement;