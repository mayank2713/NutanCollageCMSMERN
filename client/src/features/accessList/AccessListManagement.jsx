
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import DataTable from "../../components/common/DataTable";
import Button from "../../components/common/Button";

import {
  fetchAccessLists,
  deleteAccessList,
} from "../../services/accessListService";

import "../../styles/access-list.css";

function formatDate(date) {
  if (!date) return "-";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "-";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AccessListManagement() {
  const [accessLists, setAccessLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const navigate = useNavigate();

  const loadAccessLists = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetchAccessLists();
      setAccessLists(response.data || []);
    } catch (err) {
      console.error("Access List loading error:", err);

      setError(
        err.response?.data?.message ||
          "Failed to load Access List records."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccessLists();
  }, []);

  const handleDelete = async (row) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${row.controller_title}"?`
    );

    if (!confirmed) return;

    setDeletingId(row.id);
    setError("");

    try {
      await deleteAccessList(row.id);

      const response = await fetchAccessLists();
      setAccessLists(response.data || []);
    } catch (err) {
      console.error("Access List delete error:", err);

      setError(
        err.response?.data?.message ||
          "Failed to delete Access List record."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const columns = [
    {
      label: "S.No",
      render: (row, index) => index + 1,
    },
    {
      label: "Title",
      field: "controller_title",
    },
    {
      label: "Module",
      render: (row) =>
        row.menu?.menu_name ||
        row.menu?.controller_name ||
        "-",
    },
    {
      label: "Access / Privilege",
      field: "auth_function_name",
    },
    {
      label: "IP Address",
      field: "remote_address",
    },
    {
      label: "Last Modified By",
      render: (row) =>
        Number(row.edit_by) > 0
          ? row.edit_by_name || "-"
          : row.added_by_name || "-",
    },
    {
      label: "Last Modified Date",
      render: (row) =>
        formatDate(row.edit_date || row.added_date),
    },
    {
      label: "Status",
      render: (row) => {
        const isActive = Number(row.status) === 1;

        return (
          <span
            className={`cms-status-badge ${
              isActive ? "active" : "inactive"
            }`}
          >
            {isActive ? "Active" : "Inactive"}
          </span>
        );
      },
    },
    {
      label: "Action",
      render: (row) => (
        <div className="access-list-actions">
          <Button
            size="sm"
            variant="secondary"
            disabled={deletingId === row.id}
            onClick={() =>
              navigate(`/admin/access-list/${row.id}/edit`)
            }
          >
            Edit
          </Button>

          <Button
            size="sm"
            variant="danger"
            disabled={deletingId === row.id}
            onClick={() => handleDelete(row)}
          >
            {deletingId === row.id ? "Deleting..." : "Delete"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <ModulePageLayout>
      <ModulePageHeader
        title="Access List"
        description="Manage controller functions and access list configuration."
        actions={
          <Button
            onClick={() => navigate("/admin/access-list/new")}
          >
            Add Access List
          </Button>
        }
      />

      <div className="access-list-container">
        {error && (
          <div className="access-list-error">
            <span>{error}</span>

            <Button onClick={loadAccessLists}>
              Retry
            </Button>
          </div>
        )}

        <div className="access-list-table">
          <DataTable
            columns={columns}
            data={accessLists}
            loading={loading}
            emptyMessage="No Access List records found."
            rowKey="id"
          />
        </div>
      </div>
    </ModulePageLayout>
  );
}

export default AccessListManagement;
