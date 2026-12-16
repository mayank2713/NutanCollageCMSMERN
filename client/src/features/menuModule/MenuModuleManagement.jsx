import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import ModulePageLayout from "../../components/common/ModulePageLayout";
import Button from "../../components/common/Button";

import {
  fetchMenuModules,
  deleteMenuModule,
} from "../../services/menuModuleService";

import "../../styles/menu-module.css";

const PAGE_SIZE = 10;

const MenuModuleManagement = () => {
  const navigate = useNavigate();

  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [deletingId, setDeletingId] = useState(null);

  const loadModules = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetchMenuModules();

      const rows =
        response.data ??
        response.modules ??
        [];

      setModules(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load Menu Modules."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadModules();
  }, [loadModules]);

  const filteredModules = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return modules;

    return modules.filter((item) =>
      [
        item.module_name,
        item.module_url,
        item.admin_name,
        item.edited_name,
      ]
        .filter(Boolean)
        .some((field) =>
          String(field).toLowerCase().includes(value)
        )
    );
  }, [modules, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredModules.length / PAGE_SIZE)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const visibleModules = filteredModules.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.module_name}"?`
    );

    if (!confirmed) return;

    setDeletingId(item.module_id);
    setError("");
    setSuccess("");

    try {
      const response = await deleteMenuModule(item.module_id);

      setSuccess(
        response.message || "Data successfully deleted."
      );

      await loadModules();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete this module."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return date.toLocaleString("en-IN");
  };

  return (
    <ModulePageLayout>
      <div className="menu-module-page">
        <div className="menu-module-header">
          <div>
            <h1>Menu Modules</h1>
            <p>
              Manage the modules available for Front Menu
              configuration.
            </p>
          </div>

          <div className="menu-module-actions">
            <Button
              variant="secondary"
              onClick={loadModules}
              disabled={loading}
            >
              Refresh
            </Button>

            <Button
              variant="primary"
              onClick={() =>
                navigate("/admin/menu-modules/new")
              }
            >
              + Add Menu Module
            </Button>
          </div>
        </div>

        {error && (
          <div className="menu-module-alert error">
            {error}
          </div>
        )}

        {success && (
          <div className="menu-module-alert success">
            {success}
          </div>
        )}

        <div className="menu-module-card">
          <div className="menu-module-card-heading">
            <div>
              <h2>Menu Module List</h2>
              <p>
                {filteredModules.length} record(s) found
              </p>
            </div>

            <input
              type="search"
              className="menu-module-search"
              placeholder="Search modules..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          {loading ? (
            <div className="menu-module-state">
              Loading Menu Modules...
            </div>
          ) : visibleModules.length === 0 ? (
            <div className="menu-module-state">
              No Menu Modules found.
            </div>
          ) : (
            <>
              <div className="menu-module-table-wrapper">
                <table className="menu-module-table">
                  <thead>
                    <tr>
                      <th>S.No.</th>
                      <th>Module Name</th>
                      <th>Module URL</th>
                      <th>Added By</th>
                      <th>Added Date</th>
                      <th>Edited By</th>
                      <th>Edited Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {visibleModules.map((item, index) => (
                      <tr key={item.module_id}>
                        <td>{startIndex + index + 1}</td>

                        <td>{item.module_name}</td>

                        <td>{item.module_url}</td>

                        <td>{item.admin_name || "—"}</td>

                        <td>{formatDate(item.added_date)}</td>

                        <td>{item.edited_name || "—"}</td>

                        <td>{formatDate(item.edit_date)}</td>

                        <td>
                          <div className="menu-module-row-actions">
                            <button
                              type="button"
                              className="menu-module-edit"
                              onClick={() =>
                                navigate(
                                  `/admin/menu-modules/${item.module_id}/edit`
                                )
                              }
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="menu-module-delete"
                              disabled={
                                deletingId === item.module_id
                              }
                              onClick={() => handleDelete(item)}
                            >
                              {deletingId === item.module_id
                                ? "Deleting..."
                                : "Delete"}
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
                  Showing {startIndex + 1} to{" "}
                  {Math.min(
                    startIndex + PAGE_SIZE,
                    filteredModules.length
                  )}{" "}
                  of {filteredModules.length} records
                </span>

                <div>
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((page) => page - 1)
                    }
                  >
                    Previous
                  </button>

                  <span>
                    Page {currentPage} of {totalPages}
                  </span>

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

export default MenuModuleManagement;