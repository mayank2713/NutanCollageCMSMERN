
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import Button from "../../components/common/Button";
import {
  fetchFrontMenu,
  fetchFrontMenuOptions,
  fetchFrontMenus,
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
  menu_position: "0",
  tab_same_new: "1",
  mega_menu: false,
  user_type: "0",
  parent_id: "0",
};

const USER_TYPES = [
  { value: 0, label: "Public" },
  { value: 1, label: "Vendor" },
  { value: 3, label: "NOC User" },
  { value: 4, label: "All User" },
];

const createInitialForm = (location) => ({
  ...initialForm,
  type_id: String(location || 1),
});

const getLocationPath = (location) => {
  if (Number(location) === 2) return "/admin/menu/16";
  if (Number(location) === 3) return "/admin/menu/26";
  return "/admin/menu/15";
};

function FrontMenuForm({ initialLocation = null }) {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(() => createInitialForm(initialLocation));
  const [savedForm, setSavedForm] = useState(() =>
    createInitialForm(initialLocation)
  );
  const [options, setOptions] = useState({
    locations: [],
    pages: [],
    modules: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [parentError, setParentError] = useState("");
  const [parentMenus, setParentMenus] = useState([]);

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
          const loadedForm = {
            ...initialForm,
            ...menu,
            type_id: String(menu.type_id),
            page_module_link: String(menu.page_module_link),
            page_module_id: String(
              menu.page_id || menu.module_id || ""
            ),
            menu_position: String(
              Number(menu.type_id) === 2 ? 0 : menu.menu_position ?? 0
            ),
            tab_same_new: String(menu.tab_same_new ?? 1),
            mega_menu: Boolean(Number(menu.mega_menu)),
            user_type: String(menu.user_type ?? 0),
            parent_id: String(menu.parent_id ?? 0),
          };
          setForm(loadedForm);
          setSavedForm(loadedForm);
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

  useEffect(() => {
    let active = true;
    async function loadParents() {
      try {
        setParentError("");
        const response = await fetchFrontMenus(Number(form.type_id));
        if (!active) return;
        const rows = response.data || [];
        const excludedIds = new Set();
        if (editing) {
          excludedIds.add(Number(id));
          let foundDescendant = true;
          while (foundDescendant) {
            foundDescendant = false;
            rows.forEach((menu) => {
              const menuId = Number(menu.id);
              if (
                !excludedIds.has(menuId) &&
                excludedIds.has(Number(menu.parent_id || 0))
              ) {
                excludedIds.add(menuId);
                foundDescendant = true;
              }
            });
          }
        }
        setParentMenus(
          rows.filter((menu) => !excludedIds.has(Number(menu.id)))
        );
      } catch (err) {
        if (active) {
          setParentMenus([]);
          setParentError(
            err.response?.data?.message || "Unable to load parent menus."
          );
        }
      }
    }
    if (form.type_id) loadParents();
    return () => {
      active = false;
    };
  }, [form.type_id, editing, id]);

  const change = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "type_id"
        ? {
            menu_position:
              Number(value) === 2
                ? "0"
                : previous.menu_position === "0"
                  ? "1"
                  : previous.menu_position,
            parent_id: "0",
          }
        : {}),
      ...(name === "page_module_link"
        ? { page_module_id: "", custom_url: "", html_block: "", mega_menu: false }
        : {}),
    }));
  };

  const contentType = Number(form.page_module_link);
  const selectedOptions =
    contentType === 1 ? options.pages : options.modules;
  const selectedOptionExists = selectedOptions.some((item) =>
    String(contentType === 1 ? item.page_id : item.module_id) ===
    String(form.page_module_id)
  );
  const selectedReferenceMissing =
    editing &&
    [1, 2].includes(contentType) &&
    Boolean(form.page_module_id) &&
    !selectedOptionExists;
  const selectedParentMissing =
    editing &&
    Number(form.parent_id) !== 0 &&
    !parentMenus.some((menu) => Number(menu.id) === Number(form.parent_id));

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (contentType === 4 && !form.html_block.trim()) {
      setError("HTML content is required.");
      return;
    }
    if (
      contentType === 3 &&
      /^(javascript|data|vbscript):/i.test(form.custom_url.trim())
    ) {
      setError("The custom URL uses an unsafe protocol.");
      return;
    }

    const payload = {
      ...form,
      type_id: Number(form.type_id),
      page_module_link: contentType,
      page_module_id: Number(form.page_module_id) || 0,
      menu_position: Number(form.menu_position),
      tab_same_new: Number(form.tab_same_new),
      user_type: Number(form.user_type),
      mega_menu: form.mega_menu ? 1 : 0,
      parent_id: Number(form.parent_id),
    };

    try {
      setSaving(true);
      if (editing) {
        await updateFrontMenu(id, payload);
      } else {
        await createFrontMenu(payload);
      }
      navigate(getLocationPath(form.type_id), {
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

      {error && <div className="front-menu-alert error" role="alert">{error}</div>}
      {parentError && <div className="front-menu-alert error" role="alert">{parentError}</div>}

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
                {selectedReferenceMissing && (
                  <option value={form.page_module_id}>
                    Unavailable {contentType === 1 ? "page" : "module"} (ID{" "}
                    {form.page_module_id}) — source record missing
                  </option>
                )}
                {selectedOptions.map((item) => (
                  <option
                    key={contentType === 1 ? item.page_id : item.module_id}
                    value={contentType === 1 ? item.page_id : item.module_id}
                  >
                    {contentType === 1
                      ? item.page_title_en || item.page_url
                      : item.module_name}
                  </option>
                ))}
              </select>
              {selectedReferenceMissing && (
                <small className="front-menu-reference-note" role="status">
                  The existing link references a {contentType === 1 ? "page" : "module"} that is not present in the source data. Keep it unchanged or choose an available replacement.
                </small>
              )}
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
              <div className="front-menu-rich-toolbar">
                <button type="button" onClick={() => document.execCommand("bold")}><b>B</b></button>
                <button type="button" onClick={() => document.execCommand("italic")}><i>I</i></button>
                <button type="button" onClick={() => document.execCommand("insertUnorderedList")}>List</button>
                <button type="button" onClick={() => document.execCommand("formatBlock", false, "h3")}>H3</button>
                <button type="button" onClick={() => document.execCommand("createLink", false, window.prompt("Link URL") || "")}>Link</button>
              </div>
              <div
                className="front-menu-rich-editor"
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-multiline="true"
                dangerouslySetInnerHTML={{ __html: form.html_block }}
                onInput={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    html_block: event.currentTarget.innerHTML,
                  }))
                }
              />
            </label>
          )}

          <label>
            Menu Title (Hindi) *
            <input
              name="title_hi"
              value={form.title_hi}
              onChange={change}
              minLength={2}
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
              minLength={2}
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
              minLength={2}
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

          {Number(form.type_id) !== 2 && (
            <label>
              Menu Position
              <select name="menu_position" value={form.menu_position} onChange={change}>
                <option value="0">Default</option>
                <option value="1">Left</option>
                <option value="2">Right</option>
              </select>
            </label>
          )}

          {Number(form.type_id) !== 2 && (
            <label>
              Parent Menu
              <select name="parent_id" value={form.parent_id} onChange={change}>
                <option value="0">No Parent / Top Level</option>
                {selectedParentMissing && (
                  <option value={form.parent_id}>
                    Existing parent (ID {form.parent_id}) unavailable or circular
                  </option>
                )}
                {parentMenus.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title_en}
                  </option>
                ))}
              </select>
              {selectedParentMissing && (
                <span className="front-menu-field-note">
                  Keep the current parent unchanged, or select a valid parent to
                  repair this relationship.
                </span>
              )}
            </label>
          )}

          <label>
            User Type *
            <select name="user_type" value={form.user_type} onChange={change}>
              {USER_TYPES.map((userType) => (
                <option key={userType.value} value={userType.value}>
                  {userType.label}
                </option>
              ))}
              {!USER_TYPES.some(
                (userType) => userType.value === Number(form.user_type)
              ) && (
                <option value={form.user_type}>
                  Existing User Type {form.user_type}
                </option>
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
            onClick={() => {
              setForm(editing ? { ...savedForm } : createInitialForm(initialLocation || form.type_id));
              setError("");
            }}
          >
            Clear
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(getLocationPath(form.type_id))}
          >
            Back
          </Button>
        </div>
      </form>
    </ModulePageLayout>
  );
}

export default FrontMenuForm;
