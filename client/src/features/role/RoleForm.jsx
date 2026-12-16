
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Button from "../../components/common/Button";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import PrivilegeTree from "./PrivilegeTree";

import {
  fetchRoleById,
  fetchRoleMenuTree,
  createRole,
  updateRole,
} from "../../services/roleService";

import {
  applySelectedMenuIds,
  getSelectedMenuIds,
} from "./roleTreeUtils";

import "../../styles/role-management.css";

const RoleForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const isEditMode = Boolean(id);

  const [formData, setFormData] = useState({
    upm_name: "",
    upm_description: "",
    isdelete: 0,
  });

  const [tree, setTree] = useState([]);
  const [expandedIds, setExpandedIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadForm();
  }, [id]);

  const normalizeTree = (nodes = []) =>
    nodes.map((node) => ({
      ...node,
      _selected: node.selected === true || node._selected === true,
      children: normalizeTree(node.children || []),
    }));

  const loadForm = async () => {
    setLoading(true);
    setError("");

    try {
      if (isEditMode) {
        const response = await fetchRoleById(id);

        const roleData = response.data?.role;
        const menuTree = response.data?.menuTree || [];

        if (!roleData) {
          throw new Error("Role data was not returned by the server.");
        }

        setFormData({
          upm_name: roleData.upm_name || "",
          upm_description: roleData.upm_description || "",
          isdelete: Number(roleData.isdelete ?? 0),
        });

        setTree(normalizeTree(menuTree));
      } else {
        const response = await fetchRoleMenuTree();
        const menuTree = response.data || [];

        setFormData({
          upm_name: "",
          upm_description: "",
          isdelete: 0,
        });

        setTree(normalizeTree(menuTree));
      }
    } catch (err) {
      console.error("Role form loading error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load role form."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleStatusChange = (event) => {
    setFormData((prev) => ({
      ...prev,
      isdelete: Number(event.target.value),
    }));
  };

  const handleTreeChange = (updatedTree) => {
    setTree(updatedTree);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.upm_name.trim()) {
      setError("Role Name is required.");
      return;
    }

    if (!formData.upm_description.trim()) {
      setError("Role Description is required.");
      return;
    }

    setSaving(true);

    try {
      const selectedIds = getSelectedMenuIds(tree);

      const payload = {
        upm_name: formData.upm_name.trim(),
        upm_description: formData.upm_description.trim(),
        ids: selectedIds,
      };

      if (isEditMode) {
        payload.isdelete = Number(formData.isdelete);

        await updateRole(id, payload);
        setSuccess("Role updated successfully.");
      } else {
        await createRole(payload);
        setSuccess("Role created successfully.");
      }

      navigate("/admin/menu/6");
    } catch (err) {
      console.error("Role save error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to save role."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ModulePageLayout>
        <div className="role-loading">
          Loading role form...
        </div>
      </ModulePageLayout>
    );
  }

  return (
    <ModulePageLayout>
      <div className="role-form-page">
        <div className="role-form-header">
          <div>
            <h1>{isEditMode ? "Edit Role" : "Add Role"}</h1>

            <p>
              {isEditMode
                ? "Modify role information and menu privileges."
                : "Create a role and assign menu privileges."}
            </p>
          </div>

          <Button
            variant="secondary"
            onClick={() => navigate("/admin/menu/6")}
          >
            Back to Roles
          </Button>
        </div>

        {error && (
          <div className="role-alert role-alert-error">
            {error}
          </div>
        )}

        {success && (
          <div className="role-alert role-alert-success">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="role-form-card">
            <h2>Role Information</h2>

            <div className="role-form-grid">
              <div className="role-form-field">
                <label htmlFor="upm_name">
                  Role Name <span>*</span>
                </label>

                <input
                  id="upm_name"
                  name="upm_name"
                  type="text"
                  value={formData.upm_name}
                  onChange={handleChange}
                  maxLength={50}
                  placeholder="Enter role name"
                  required
                />

                <small>
                  Maximum 50 characters.
                </small>
              </div>

              <div className="role-form-field">
                <label htmlFor="upm_description">
                  Role Description <span>*</span>
                </label>

                <textarea
                  id="upm_description"
                  name="upm_description"
                  value={formData.upm_description}
                  onChange={handleChange}
                  maxLength={350}
                  rows={4}
                  placeholder="Enter role description"
                  required
                />

                <small>
                  Maximum 350 characters.
                </small>
              </div>

              {isEditMode && (
                <div className="role-form-field">
                  <label htmlFor="isdelete">
                    Status
                  </label>

                  <select
                    id="isdelete"
                    name="isdelete"
                    value={formData.isdelete}
                    onChange={handleStatusChange}
                  >
                    <option value={0}>Active</option>
                    <option value={1}>Inactive</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="role-form-card">
            <div className="role-privilege-heading">
              <div>
                <h2>Menu Privileges</h2>

                <p>
                  Select the menus this role is allowed to access.
                </p>
              </div>
            </div>

            <PrivilegeTree
              tree={tree}
              onChange={handleTreeChange}
              expandedIds={expandedIds}
              onExpandedChange={setExpandedIds}
            />
          </div>

          <div className="role-form-actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/admin/menu/6")}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              loading={saving}
              disabled={saving}
            >
              {isEditMode ? "Update Role" : "Save Role"}
            </Button>
          </div>
        </form>
      </div>
    </ModulePageLayout>
  );
};

export default RoleForm;
