import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import Button from "../../components/common/Button";
import ModulePageLayout from "../../components/common/ModulePageLayout";

import {
  fetchACLById,
  fetchACLRoles,
  fetchACLModules,
  createACL,
  updateACL,
} from "../../services/aclService";

import "../../styles/role-management.css";

const ACLForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const isEditMode = Boolean(id);

  const [roles, setRoles] = useState([]);
  const [modules, setModules] = useState([]);
  const [functions, setFunctions] = useState([]);

  const [formData, setFormData] = useState({
    priviledge_id: "",
    menu_id: "",
    function_name: [],
    status: 1,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadForm();
  }, [id]);

  const loadForm = async () => {
    setLoading(true);
    setError("");

    try {
      const [rolesResponse, modulesResponse] = await Promise.all([
        fetchACLRoles(),
        fetchACLModules(),
      ]);

      const roleList = rolesResponse.data || [];
      const moduleList = modulesResponse.data || [];

      setRoles(roleList);
      setModules(moduleList);

      if (isEditMode) {
        const response = await fetchACLById(id);
        const acl = response.data;

        if (!acl) {
          throw new Error("ACL record was not returned by the server.");
        }

        const selectedFunctions = (acl.auth_function || "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);

        setFormData({
          priviledge_id: String(acl.priviledge_id ?? ""),
          menu_id: String(acl.menu_id ?? ""),
          function_name: selectedFunctions,
          status: Number(acl.status ?? 1),
        });

        const selectedModule = moduleList.find(
          (module) => Number(module.menu_id) === Number(acl.menu_id)
        );

        loadFunctions(selectedModule, selectedFunctions);
      }
    } catch (err) {
      console.error("ACL form loading error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load ACL form."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadFunctions = (module, selected = []) => {
    if (!module) {
      setFunctions([]);
      return;
    }

    const availableFunctions = (module.auth_function_name || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    setFunctions(availableFunctions);

    setFormData((prev) => ({
      ...prev,
      function_name: selected.filter((item) =>
        availableFunctions.includes(item)
      ),
    }));
  };

  const handleRoleChange = (event) => {
    setFormData((prev) => ({
      ...prev,
      priviledge_id: event.target.value,
    }));
  };

  const handleModuleChange = (event) => {
    const menuId = event.target.value;

    const selectedModule = modules.find(
      (module) => String(module.menu_id) === menuId
    );

    setFormData((prev) => ({
      ...prev,
      menu_id: menuId,
      function_name: [],
    }));

    loadFunctions(selectedModule, []);
  };

  const handleFunctionChange = (functionName) => {
    setFormData((prev) => {
      const exists = prev.function_name.includes(functionName);

      return {
        ...prev,
        function_name: exists
          ? prev.function_name.filter((item) => item !== functionName)
          : [...prev.function_name, functionName],
      };
    });
  };

  const handleStatusChange = (event) => {
    setFormData((prev) => ({
      ...prev,
      status: Number(event.target.value),
    }));
  };

  const handleClear = () => {
    setFormData({
      priviledge_id: "",
      menu_id: "",
      function_name: [],
      status: 1,
    });

    setFunctions([]);
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.priviledge_id) {
      setError("Privilege Name is required.");
      return;
    }

    if (!formData.menu_id) {
      setError("Module is required.");
      return;
    }

    if (!formData.function_name.length) {
      setError("Select at least one Access/Privilege function.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        priviledge_id: Number(formData.priviledge_id),
        menu_id: Number(formData.menu_id),
        function_name: formData.function_name,
        status: Number(formData.status),
      };

      if (isEditMode) {
        await updateACL(id, payload);
      } else {
        await createACL(payload);
      }

      navigate(-1);
    } catch (err) {
      console.error("ACL save error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to save ACL record."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ModulePageLayout>
        <div className="role-loading">Loading ACL form...</div>
      </ModulePageLayout>
    );
  }

  return (
    <ModulePageLayout>
      <div className="role-form-page">
        <div className="role-form-header">
          <div>
            <h1>{isEditMode ? "Update User Access List" : "User ACL"}</h1>
            <p>
              {isEditMode
                ? "Update privilege, module and assigned functions."
                : "Assign module functions to a privilege."}
            </p>
          </div>

          <Button variant="secondary" onClick={() => navigate(-1)}>
            Back
          </Button>
        </div>

        {error && (
          <div className="role-alert role-alert-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="role-form-card">
            <h2>User Access Information</h2>

            <div className="role-form-grid">
              <div className="role-form-field">
                <label htmlFor="priviledge_id">
                  Privilege Name <span>*</span>
                </label>

                <select
                  id="priviledge_id"
                  value={formData.priviledge_id}
                  onChange={handleRoleChange}
                  required
                >
                  <option value="">Select Privilege Name</option>

                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.upm_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="role-form-field">
                <label htmlFor="menu_id">
                  Module <span>*</span>
                </label>

                <select
                  id="menu_id"
                  value={formData.menu_id}
                  onChange={handleModuleChange}
                  required
                >
                  <option value="">Select Module</option>

                  {modules.map((module) => (
                    <option key={module.menu_id} value={module.menu_id}>
                      {module.controller_title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="role-form-card">
            <h2>Access / Privilege</h2>

            {!formData.menu_id ? (
              <p>Select a module to view its available functions.</p>
            ) : functions.length === 0 ? (
              <p>No functions are available for this module.</p>
            ) : (
              <div className="acl-function-list">
                {functions.map((functionName) => (
                  <label
                    key={functionName}
                    className="acl-function-item"
                  >
                    <input
                      type="checkbox"
                      checked={formData.function_name.includes(functionName)}
                      onChange={() => handleFunctionChange(functionName)}
                    />

                    <span>{functionName}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="role-form-card">
            <h2>Status</h2>

            <div className="role-form-field">
              <label htmlFor="status">
                Status <span>*</span>
              </label>

              <select
                id="status"
                value={formData.status}
                onChange={handleStatusChange}
                required
              >
                <option value={1}>Publish</option>
                <option value={0}>Pending</option>
              </select>
            </div>
          </div>

          <div className="role-form-actions">
            <Button
              type="button"
              variant="secondary"
              onClick={handleClear}
              disabled={saving}
            >
              Clear
            </Button>

            <Button
              type="submit"
              variant="primary"
              loading={saving}
              disabled={saving}
            >
              {isEditMode ? "Update" : "Submit"}
            </Button>
          </div>
        </form>
      </div>
    </ModulePageLayout>
  );
};

export default ACLForm;