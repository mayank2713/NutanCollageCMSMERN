import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import Button from "../../components/common/Button";
import {
  createMenuModule,
  fetchMenuModule,
  updateMenuModule,
} from "../../services/menuModuleService";
import "../../styles/menu-module.css";

const EMPTY_FORM = { module_name: "", module_url: "" };

function MenuModuleForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [savedForm, setSavedForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return undefined;

    let active = true;
    fetchMenuModule(id)
      .then((response) => {
        if (active) {
          const loadedForm = {
            module_name: response.data.module_name || "",
            module_url: response.data.module_url || "",
          };
          setForm(loadedForm);
          setSavedForm(loadedForm);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message || "Failed to load Menu Module."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, editing]);

  const change = (event) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const moduleName = form.module_name.trim();
    const moduleUrl = form.module_url.trim();
    if (moduleName.length < 2 || moduleName.length > 100) {
      setError("Module Name must be between 2 and 100 characters.");
      return;
    }
    if (!moduleUrl || moduleUrl.length > 100) {
      setError("URL is required and must not exceed 100 characters.");
      return;
    }
    if (/^(javascript|data|vbscript):/i.test(moduleUrl)) {
      setError("Please enter a valid module URL.");
      return;
    }

    try {
      setSaving(true);
      const payload = { module_name: moduleName, module_url: moduleUrl };
      if (editing) {
        await updateMenuModule(id, payload);
      } else {
        await createMenuModule(payload);
      }
      navigate("/admin/menu-modules", {
        state: {
          notice: editing
            ? "Data successfully updated."
            : "Data successfully submitted.",
        },
      });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save Menu Module.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModulePageLayout>
      <ModulePageHeader
        title={editing ? "Edit Menu Module" : "Add Menu Module"}
        description="Enter the module name and the route or URL used by the website."
      />

      {error && (
        <div className="menu-module-alert error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="menu-module-panel menu-module-state" role="status">
          Loading Menu Module...
        </div>
      ) : (
        <form className="menu-module-panel menu-module-form" onSubmit={submit}>
          <div className="menu-module-panel-title">
            {editing ? "Edit Menu Module" : "Add Menu Module"}
          </div>

          <div className="menu-module-field">
            <label htmlFor="module_name">Module Name <span>*</span></label>
            <input
              id="module_name"
              name="module_name"
              value={form.module_name}
              onChange={change}
              placeholder="Enter module name"
              minLength={2}
              maxLength={100}
              required
            />
          </div>

          <div className="menu-module-field">
            <label htmlFor="module_url">URL <span>*</span></label>
            <input
              id="module_url"
              name="module_url"
              value={form.module_url}
              onChange={change}
              placeholder="Enter module URL"
              maxLength={100}
              required
            />
            <small>Enter the module route or slug used by the website.</small>
          </div>

          <div className="menu-module-form-actions">
            <Button type="submit" loading={saving}>
              {editing ? "Update" : "Submit"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setForm(editing ? { ...savedForm } : EMPTY_FORM);
                setError("");
              }}
            >
              Clear
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/admin/menu/14")}
            >
              Back
            </Button>
          </div>
        </form>
      )}
    </ModulePageLayout>
  );
}

export default MenuModuleForm;
