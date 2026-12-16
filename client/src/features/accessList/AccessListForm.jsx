
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import Button from "../../components/common/Button";

import {
  fetchAccessListMenus,
  fetchAccessListById,
  saveAccessList,
  updateAccessList,
} from "../../services/accessListService";

import "../../styles/access-list.css";

function AccessListForm() {
  const navigate = useNavigate();
  const { id } = useParams();

  const isEditMode = Boolean(id);

  const [menus, setMenus] = useState([]);
  const [loadingMenus, setLoadingMenus] = useState(true);
  const [loadingRecord, setLoadingRecord] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    menu_id: "",
    controller_title: "",
    auth_function_name: "",
    status: "1",
  });

  // Load active menus
  useEffect(() => {
    const loadMenus = async () => {
      try {
        const response = await fetchAccessListMenus();
        setMenus(response.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Failed to load Modules."
        );
      } finally {
        setLoadingMenus(false);
      }
    };

    loadMenus();
  }, []);

  // Load existing record when editing
  useEffect(() => {
    if (!isEditMode) {
      setLoadingRecord(false);
      return;
    }

    const loadRecord = async () => {
      try {
        setError("");

        const response = await fetchAccessListById(id);
        const record = response.data;

        setFormData({
          menu_id: String(record.menu_id ?? ""),
          controller_title: record.controller_title ?? "",
          auth_function_name:
            record.auth_function_name ?? "",
          status: String(record.status ?? 1),
        });
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Failed to load Access List record."
        );
      } finally {
        setLoadingRecord(false);
      }
    };

    loadRecord();
  }, [id, isEditMode]);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Form validation
  const validateForm = () => {
    const title = formData.controller_title.trim();
    const functions = formData.auth_function_name.trim();

    if (!formData.menu_id) {
      return "Please select a Module.";
    }

    if (!title) {
      return "Title is required.";
    }

    if (title.length > 100) {
      return "Title must not exceed 100 characters.";
    }

    if (!/^[A-Za-z0-9 ]+$/.test(title)) {
      return "Title can contain letters, numbers and spaces only.";
    }

    if (!functions || functions.length < 2) {
      return "Function names must be at least 2 characters.";
    }

    if (functions.length > 512) {
      return "Function names must not exceed 512 characters.";
    }

    if (!/^[A-Za-z,_-]+$/.test(functions)) {
      return "Function names may contain letters, commas, underscores and hyphens only.";
    }

    if (functions.split(",").some((name) => !name.trim())) {
      return "Function names cannot contain empty entries.";
    }

    return "";
  };

  // Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    const payload = {
      menu_id: Number(formData.menu_id),
      controller_title: formData.controller_title.trim(),
      auth_function_name:
        formData.auth_function_name.trim(),
      status: Number(formData.status),
    };

    try {
      setSaving(true);

      if (isEditMode) {
        await updateAccessList(id, payload);
      } else {
        await saveAccessList(payload);
      }

      navigate("/admin/menu/8");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          `Failed to ${isEditMode ? "update" : "create"} Access List.`
      );
    } finally {
      setSaving(false);
    }
  };

  // Loading state
  if (loadingRecord || loadingMenus) {
    return (
      <ModulePageLayout>
        <ModulePageHeader
          title={isEditMode ? "Edit Access List" : "Add Access List"}
          description="Configure controller functions for a CMS module."
        />

        <div className="access-list-form-container">
          Loading form...
        </div>
      </ModulePageLayout>
    );
  }

  return (
    <ModulePageLayout>
      <ModulePageHeader
        title={isEditMode ? "Edit Access List" : "Add Access List"}
        description="Configure controller functions for a CMS module."
      />

      <div className="access-list-form-container">
        {error && (
          <div className="access-list-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="access-list-form-grid">

            {/* Module */}
            <div className="access-list-form-group">
              <label htmlFor="menu_id">
                Module <span className="required">*</span>
              </label>

              <select
                id="menu_id"
                name="menu_id"
                value={formData.menu_id}
                onChange={handleChange}
              >
                <option value="">Select Module</option>

                {menus.map((menu) => (
                  <option key={menu.id} value={menu.id}>
                    {menu.controller_name || menu.menu_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Title */}
            <div className="access-list-form-group">
              <label htmlFor="controller_title">
                Title <span className="required">*</span>
              </label>

              <input
                type="text"
                id="controller_title"
                name="controller_title"
                value={formData.controller_title}
                onChange={handleChange}
                maxLength={100}
                placeholder="Enter Title"
              />
            </div>

            {/* Functions */}
            <div className="access-list-form-group full-width">
              <label htmlFor="auth_function_name">
                Access / Privilege{" "}
                <span className="required">*</span>
              </label>

              <textarea
                id="auth_function_name"
                name="auth_function_name"
                value={formData.auth_function_name}
                onChange={handleChange}
                maxLength={512}
                rows={4}
                placeholder="Example: index,add,edit,delete"
              />

              <small>
                Enter controller function names separated by commas.
              </small>
            </div>

            {/* Status */}
            <div className="access-list-form-group">
              <label htmlFor="status">
                Status <span className="required">*</span>
              </label>

              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="1">Active</option>
                <option value="0">Inactive</option>
              </select>
            </div>

          </div>

          {/* Actions */}
          <div className="access-list-form-actions">
            <Button
              type="submit"
              disabled={saving}
              loading={saving}
            >
              {saving
                ? isEditMode
                  ? "Updating..."
                  : "Saving..."
                : isEditMode
                  ? "Update"
                  : "Save"}
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/admin/menu/8")}
              disabled={saving}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </ModulePageLayout>
  );
}

export default AccessListForm;
