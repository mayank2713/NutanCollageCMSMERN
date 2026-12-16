
import { useEffect, useState } from "react";
import "../../styles/menu-form.css";
import { createMenu, updateMenu } from "../../services/menuService";

const initialFormData = {
  menu_name: "",
  controller_name: "",
  icon_class: "",
  action: "",
  tab_same_new: "1",
  is_active: "1",
};

function MenuForm({ onMenuCreated, editingMenu, onCancelEdit }) {
  const [formData, setFormData] = useState(initialFormData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (editingMenu) {
      setFormData({
        menu_name: editingMenu.menu_name || "",
        controller_name: editingMenu.controller_name || "",
        icon_class: editingMenu.icon_class || "",
        action: editingMenu.action || "",
        tab_same_new: String(editingMenu.tab_same_new ?? 1),
        is_active: String(editingMenu.is_active ?? 1),
      });

      setError("");
      setSuccess("");
    } else {
      setFormData(initialFormData);
    }
  }, [editingMenu]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (loading) return;

    const isEditing = editingMenu !== null && editingMenu !== undefined;

    try {
      setLoading(true);

      const payload = {
        ...formData,
        tab_same_new: Number(formData.tab_same_new),
        is_active: Number(formData.is_active),
      };

      const result = isEditing
        ? await updateMenu(editingMenu.id, payload)
        : await createMenu(payload);

      if (!result.success) {
        throw new Error(result.message || "Failed to save menu.");
      }

      setSuccess(
        isEditing
          ? "Menu updated successfully."
          : "Menu created successfully."
      );

      setFormData(initialFormData);

      if (isEditing && onCancelEdit) {
        onCancelEdit();
      }

      if (onMenuCreated) {
        await onMenuCreated();
      }
    } catch (err) {
      console.error("Menu Save Error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleNew = () => {
    setFormData(initialFormData);
    setError("");
    setSuccess("");

    if (onCancelEdit) {
      onCancelEdit();
    }
  };

  return (
    <div className="menu-form-card">
      <div className="menu-form-heading">
        <h3>{editingMenu ? "Edit Menu" : "Create Menu"}</h3>
      </div>

      <form onSubmit={handleSubmit} className="menu-form">
        <div className="menu-form-grid">
          <div className="menu-form-group">
            <label htmlFor="menu_name">
              Menu Name <span className="menu-form-required">*</span>
            </label>

            <input
              type="text"
              id="menu_name"
              name="menu_name"
              value={formData.menu_name}
              onChange={handleChange}
              placeholder="Enter Menu name"
              maxLength={40}
              required
            />
          </div>

          <div className="menu-form-group">
            <label htmlFor="controller_name">
              Controller Name <span className="menu-form-required">*</span>
            </label>

            <input
              type="text"
              id="controller_name"
              name="controller_name"
              value={formData.controller_name}
              onChange={handleChange}
              placeholder="Enter Controller name"
              maxLength={50}
              required
            />
          </div>

          <div className="menu-form-group">
            <label htmlFor="icon_class">
              Icon Class Name <span className="menu-form-required">*</span>
            </label>

            <input
              type="text"
              id="icon_class"
              name="icon_class"
              value={formData.icon_class}
              onChange={handleChange}
              placeholder="Enter Icon class name"
              maxLength={50}
              required
            />
          </div>

          <div className="menu-form-group">
            <label htmlFor="action">Action Name</label>

            <input
              type="text"
              id="action"
              name="action"
              value={formData.action}
              onChange={handleChange}
              placeholder="Enter Action name"
              maxLength={50}
            />
          </div>

          <div className="menu-form-group">
            <label htmlFor="tab_same_new">Open Tab</label>

            <select
              id="tab_same_new"
              name="tab_same_new"
              value={formData.tab_same_new}
              onChange={handleChange}
            >
              <option value="1">Same Tab</option>
              <option value="2">New Tab</option>
            </select>
          </div>

          <div className="menu-form-group">
            <label htmlFor="is_active">Menu Status</label>

            <select
              id="is_active"
              name="is_active"
              value={formData.is_active}
              onChange={handleChange}
            >
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="menu-form-alert menu-form-alert-error">
            {error}
          </div>
        )}

        {success && (
          <div className="menu-form-alert menu-form-alert-success">
            {success}
          </div>
        )}

        <div className="menu-form-actions">
          <button
            type="submit"
            className="menu-form-submit"
            disabled={loading}
          >
            {loading
              ? "Saving..."
              : editingMenu
                ? "Update"
                : "Submit"}
          </button>

          <button
            type="button"
            className="menu-form-new"
            onClick={handleNew}
            disabled={loading}
          >
            New
          </button>
        </div>
      </form>
    </div>
  );
}

export default MenuForm;
