import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import Button from "../../components/common/Button";
import RichTextEditor from "../../components/common/RichTextEditor";
import { createPage, fetchPage, updatePage } from "../../services/pageService";
import "../../styles/menu-module.css";
import "../../styles/page-management.css";

const EMPTY_FORM = {
  page_title_hi: "",
  page_description_hi: "",
  page_title_en: "",
  page_description_en: "",
  page_url: "",
  page_status: 1,
  meta_title: "",
  meta_keyword: "",
  meta_desc: "",
};

function toSlug(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function PageForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [savedForm, setSavedForm] = useState(EMPTY_FORM);
  const [readOnly, setReadOnly] = useState(false);
  const [slugTouched, setSlugTouched] = useState(editing);
  const [editorResetKey, setEditorResetKey] = useState(0);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return undefined;
    let active = true;
    fetchPage(id)
      .then((response) => {
        if (!active) return;
        const page = response.data.data;
        const loaded = {
          page_title_hi: page.page_title_hi || "",
          page_description_hi: page.page_description_hi || "",
          page_title_en: page.page_title_en || "",
          page_description_en: page.page_description_en || "",
          page_url: page.page_url || "",
          page_status: Number(page.page_status),
          meta_title: page.meta_title || "",
          meta_keyword: page.meta_keyword || "",
          meta_desc: page.meta_desc || "",
        };
        setForm(loaded);
        setSavedForm(loaded);
        setReadOnly(Boolean(page.read_only));
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load Page.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editing, id]);

  const change = (event) => {
    const { name, value } = event.target;
    setForm((previous) => {
      const next = { ...previous, [name]: value };
      if (name === "page_title_en" && !slugTouched) {
        next.page_url = toSlug(value);
      }
      return next;
    });
    if (name === "page_url") setSlugTouched(true);
  };

  const changeDescriptionHi = useCallback((value) => {
    setForm((previous) => ({ ...previous, page_description_hi: value }));
  }, []);

  const changeDescriptionEn = useCallback((value) => {
    setForm((previous) => ({ ...previous, page_description_en: value }));
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const payload = {
      ...form,
      page_title_hi: form.page_title_hi.trim(),
      page_title_en: form.page_title_en.trim(),
      page_url: toSlug(form.page_url),
      meta_title: form.meta_title.trim(),
      meta_keyword: form.meta_keyword.trim(),
      meta_desc: form.meta_desc.trim(),
    };
    if (payload.page_title_hi.length < 2 || payload.page_title_hi.length > 255) {
      setError("Hindi Title must be between 2 and 255 characters.");
      return;
    }
    if (payload.page_title_en.length < 2 || payload.page_title_en.length > 255) {
      setError("English Title must be between 2 and 255 characters.");
      return;
    }
    if (!payload.page_description_hi.trim() || !payload.page_description_en.trim()) {
      setError("Both Hindi and English descriptions are required.");
      return;
    }
    if (payload.page_url.length < 2 || payload.page_url.length > 100) {
      setError("Page URL must be between 2 and 100 characters.");
      return;
    }
    if ([payload.meta_title, payload.meta_keyword, payload.meta_desc].some((value) => value.length > 200)) {
      setError("SEO fields must not exceed 200 characters.");
      return;
    }
    if (readOnly) return;

    setSaving(true);
    try {
      if (editing) await updatePage(id, payload);
      else await createPage(payload);
      navigate("/admin/menu/5", {
        state: { notice: editing ? "Page successfully updated." : "Page successfully submitted." },
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to save Page.");
    } finally {
      setSaving(false);
    }
  };

  const clearForm = () => {
    setForm(editing ? { ...savedForm } : { ...EMPTY_FORM });
    setEditorResetKey((current) => current + 1);
    setError("");
  };

  return (
    <ModulePageLayout>
      <div className="page-management">
        <ModulePageHeader
          title={editing ? "Edit Page" : "Add Page"}
          description="Manage Hindi and English page content, SEO metadata, and publication status."
        />
        {error && <div className="menu-module-alert error" role="alert">{error}</div>}
        {loading ? (
          <div className="menu-module-panel menu-module-state" role="status">Loading Page...</div>
        ) : (
          <form className="menu-module-panel page-form" onSubmit={submit}>
            <div className="menu-module-panel-title">
              {editing ? "Update Page Details" : "Add Page Details"}
            </div>
            {readOnly && (
              <p className="page-read-only-note" role="status">
                This system page is read-only.
              </p>
            )}

            <div className="page-form-grid">
              <div className="menu-module-field">
                <label htmlFor="page_title_hi">Page Title (Hindi) <span>*</span></label>
                <input
                  id="page_title_hi"
                  name="page_title_hi"
                  value={form.page_title_hi}
                  onChange={change}
                  minLength={2}
                  maxLength={255}
                  required
                  readOnly={readOnly}
                />
              </div>
              <div className="menu-module-field">
                <label htmlFor="page_title_en">Page Title (English) <span>*</span></label>
                <input
                  id="page_title_en"
                  name="page_title_en"
                  value={form.page_title_en}
                  onChange={change}
                  minLength={2}
                  maxLength={255}
                  required
                  readOnly={readOnly}
                />
              </div>
              <div className="menu-module-field">
                <label htmlFor="page_url">Page URL / Slug <span>*</span></label>
                <input
                  id="page_url"
                  name="page_url"
                  value={form.page_url}
                  onChange={change}
                  maxLength={100}
                  pattern="[a-zA-Z0-9_-]+"
                  required
                  readOnly={readOnly}
                />
                <small>Public address: /page/{form.page_url || "page-url"}</small>
              </div>
              <div className="menu-module-field">
                <label htmlFor="page_status">Publication Status <span>*</span></label>
                <select
                  id="page_status"
                  name="page_status"
                  value={form.page_status}
                  onChange={change}
                  disabled={readOnly}
                  required
                >
                  <option value={1}>Publish</option>
                  <option value={0}>Pending</option>
                </select>
              </div>
            </div>

            <div className="page-editor-grid">
              <RichTextEditor
                key={`hi-${editorResetKey}`}
                label="Page Description (Hindi)"
                value={form.page_description_hi}
                onChange={changeDescriptionHi}
                readOnly={readOnly}
              />
              <RichTextEditor
                key={`en-${editorResetKey}`}
                label="Page Description (English)"
                value={form.page_description_en}
                onChange={changeDescriptionEn}
                readOnly={readOnly}
              />
            </div>

            <fieldset className="page-seo-fields">
              <legend>Search Engine Optimization (SEO)</legend>
              <div className="page-form-grid">
                <div className="menu-module-field">
                  <label htmlFor="meta_title">Meta Title</label>
                  <input id="meta_title" name="meta_title" maxLength={200} value={form.meta_title} onChange={change} readOnly={readOnly} />
                </div>
                <div className="menu-module-field">
                  <label htmlFor="meta_keyword">Meta Keywords</label>
                  <input id="meta_keyword" name="meta_keyword" maxLength={200} value={form.meta_keyword} onChange={change} readOnly={readOnly} />
                </div>
                <div className="menu-module-field page-seo-description">
                  <label htmlFor="meta_desc">Meta Description</label>
                  <textarea id="meta_desc" name="meta_desc" maxLength={200} rows={3} value={form.meta_desc} onChange={change} readOnly={readOnly} />
                </div>
              </div>
            </fieldset>

            <div className="menu-module-form-actions">
              {!readOnly && (
                <Button type="submit" loading={saving}>
                  {editing ? "Update" : "Submit"}
                </Button>
              )}
              <Button type="button" variant="secondary" onClick={clearForm} disabled={saving || readOnly}>
                Clear
              </Button>
              <Button type="button" variant="secondary" onClick={() => navigate("/admin/menu/5")}>
                Back
              </Button>
            </div>
          </form>
        )}
      </div>
    </ModulePageLayout>
  );
}
