
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import Button from "../../components/common/Button";
import {
  fetchFrontMenu,
  fetchFrontMenuOptions,
  createFrontMenu,
  updateFrontMenu,
} from "../../services/frontMenuService";
import "../../styles/front-menu.css";

const initialForm = {
  type_id: "1",
  page_module_link: "1",
  page_module_id: "",
  custom_url: "",
  html_block: "",
  title_hi: "",
  title_en: "",
  icon_class: "",
  menu_position: "1",
  tab_same_new: "1",
  mega_menu: false,
  user_type: "0",
};

function FrontMenuForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [options, setOptions] = useState({
    locations: [],
    pages: [],
    modules: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        const optionResponse = await fetchFrontMenuOptions();
        if (!active) return;

        setOptions(optionResponse.data || {
          locations: [],
          pages: [],
          modules: [],
        });

        if (editing) {
          const response = await fetchFrontMenu(id);
          if (!active) return;

          const menu = response.data;
          setForm({
            ...initialForm,
            ...menu,
            type_id: String(menu.type_id),
            page_module_link: String(menu.page_module_link),
            page_module_id: String(
              menu.page_id || menu.module_id || ""
            ),
            menu_position: String(menu.menu_position ?? 1),
            tab_same_new: String(menu.tab_same_new ?? 1),
            mega_menu: Boolean(Number(menu.mega_menu)),
            user_type: String(menu.user_type ?? 0),
          });
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Unable to load menu form.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [id, editing]);

  const change = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "page_module_link"
        ? { page_module_id: "", custom_url: "", html_block: "", mega_menu: false }
        : {}),
    }));
  };

  const contentType = Number(form.page_module_link);
  const selectedOptions =
    contentType === 1 ? options.pages : options.modules;

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const payload = {
      ...form,
      type_id: Number(form.type_id),
      page_module_link: contentType,
      page_module_id: Number(form.page_module_id) || 0,
      menu_position: Number(form.menu_position),
      tab_same_new: Number(form.tab_same_new),
      user_type: Number(form.user_type),
      mega_menu: form.mega_menu ? 1 : 0,
    };

    try {
      setSaving(true);
      if (editing) {
        await updateFrontMenu(id, payload);
      } else {
        await createFrontMenu(payload);
      }
      navigate("/admin/front-menu", {
        state: { notice: editing ? "Data successfully updated." : "Data successfully submitted." },
      });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save Front Menu.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ModulePageLayout>
        <div className="front-menu-empty">Loading...</div>
      </ModulePageLayout>
    );
  }

  return (
    <ModulePageLayout>
      <ModulePageHeader
        title={editing ? "Edit Front Menu" : "Add Front Menu"}
        description="Configure the public website navigation entry."
      />

      {error && <div className="front-menu-alert error">{error}</div>}

      <form className="front-menu-form" onSubmit={submit}>
        <div className="front-menu-form-grid">
          <label>
            Menu Location *
            <select name="type_id" value={form.type_id} onChange={change} required>
              {options.locations.map((item) => (
                <option key={item.menu_type_id} value={item.menu_type_id}>
                  {item.menu_type_title}
                </option>
              ))}
            </select>
          </label>

          <label>
            Menu Type *
            <select
              name="page_module_link"
              value={form.page_module_link}
              onChange={change}
              required
            >
              <option value="1">Pages</option>
              <option value="2">Modules</option>
              <option value="3">Custom Link</option>
              <option value="4">Custom HTML</option>
            </select>
          </label>

          {(contentType === 1 || contentType === 2) && (
            <label className="full">
              {contentType === 1 ? "Page" : "Module"} *
              <select
                name="page_module_id"
                value={form.page_module_id}
                onChange={change}
                required
              >
                <option value="">-- Select --</option>
                {selectedOptions.map((item) => (
                  <option
                    key={contentType === 1 ? item.page_id : item.module_id}
                    value={contentType === 1 ? item.page_id : item.module_id}
                  >
                    {contentType === 1
                      ? item.page_url
                      : item.module_name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {contentType === 3 && (
            <label className="full">
              Custom URL *
              <input
                name="custom_url"
                value={form.custom_url}
                onChange={change}
                maxLength={255}
                required
              />
            </label>
          )}

          {contentType === 4 && (
            <label className="full">
              HTML Block *
              <textarea
                name="html_block"
                value={form.html_block}
                onChange={change}
                rows={8}
                required
              />
            </label>
          )}

          <label>
            Menu Title (Hindi) *
            <input
              name="title_hi"
              value={form.title_hi}
              onChange={change}
              maxLength={150}
              required
            />
          </label>

          <label>
            Menu Title (English) *
            <input
              name="title_en"
              value={form.title_en}
              onChange={change}
              maxLength={150}
              required
            />
          </label>

          <label>
            Icon Class
            <input
              name="icon_class"
              value={form.icon_class}
              onChange={change}
              maxLength={40}
            />
          </label>

          <label>
            URL Open In *
            <select name="tab_same_new" value={form.tab_same_new} onChange={change}>
              <option value="1">Same Tab</option>
              <option value="2">New Tab</option>
            </select>
          </label>

          <label>
            Menu Position
            <select name="menu_position" value={form.menu_position} onChange={change}>
              <option value="1">Left</option>
              <option value="2">Right</option>
            </select>
          </label>

          <label>
            User Type *
            <select name="user_type" value={form.user_type} onChange={change}>
              <option value="0">Public</option>
              <option value="1">Vendor</option>
              <option value="3">NOC User</option>
              <option value="4">All User</option>
              {![0, 1, 3, 4].includes(Number(form.user_type)) && (
                <option value={form.user_type}>{form.user_type}</option>
              )}
            </select>
          </label>

          {contentType === 3 && (
            <label className="front-menu-checkbox full">
              <input
                type="checkbox"
                name="mega_menu"
                checked={form.mega_menu}
                onChange={change}
              />
              Enable Mega Menu
            </label>
          )}
        </div>

        <div className="front-menu-form-actions">
          <Button type="submit" loading={saving}>
            {editing ? "Update" : "Submit"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setForm(initialForm)}
          >
            Clear
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate("/admin/front-menu")}
          >
            Back
          </Button>
        </div>
      </form>
    </ModulePageLayout>
  );
}

export default FrontMenuForm;
