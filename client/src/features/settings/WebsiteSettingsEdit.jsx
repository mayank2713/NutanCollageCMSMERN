import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../../components/common/Button";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import RichTextEditor from "../../components/common/RichTextEditor";
import {
  fetchWebsiteSettingsById,
  fetchWebsiteSettingsFiles,
  fetchWebsiteSettingsImages,
  getWebsiteSettingsFileUploadUrl,
  getWebsiteSettingsImageUploadUrl,
  updateWebsiteSettings,
} from "../../services/settingsService";
import { getPublicAssetPath } from "../public-website/utils/publicSiteUtils";
import "../../styles/page-management.css";
import "../../styles/user-management.css";
import "../../styles/website-settings.css";

const EMPTY_FORM = {
  website_name: "",
  website_name_en: "",
  tag_line_hi: "",
  tag_line_en: "",
  address_hi: "",
  address_en: "",
};

function todayAsLegacyDate() {
  const date = new Date();
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}-${month}-${date.getFullYear()}`;
}

function getEditForm(settings) {
  return {
    ...EMPTY_FORM,
    website_name: settings.website_name || "",
    website_name_en: settings.website_name_en || "",
    tag_line_hi: settings.tag_line_hi || "",
    tag_line_en: settings.tag_line_en || "",
    address_hi: settings.address_hi || "",
    address_en: settings.address_en || "",
    last_updated_on: todayAsLegacyDate(),
  };
}

function useImagePreview() {
  const [preview, setPreview] = useState("");
  const previewRef = useRef("");

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  const updatePreview = (selectedFile) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = selectedFile?.type.startsWith("image/")
      ? URL.createObjectURL(selectedFile)
      : "";
    setPreview(previewRef.current);
  };

  return [preview, updatePreview];
}

export default function WebsiteSettingsEdit() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [settings, setSettings] = useState(null);
  const [initialForm, setInitialForm] = useState(EMPTY_FORM);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loadedId, setLoadedId] = useState("");
  const [logo, setLogo] = useState(null);
  const [favicon, setFavicon] = useState(null);
  const [adminLogo, setAdminLogo] = useState(null);
  const [logoPreview, updateLogoPreview] = useImagePreview();
  const [faviconPreview, updateFaviconPreview] = useImagePreview();
  const [adminLogoPreview, updateAdminLogoPreview] = useImagePreview();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editorVersion, setEditorVersion] = useState(0);
  const [fileInputVersion, setFileInputVersion] = useState(0);

  useEffect(() => {
    let active = true;
    fetchWebsiteSettingsById(id)
      .then((response) => {
        if (active) {
          const loaded = response.data;
          const nextForm = getEditForm(loaded);
          setSettings(loaded);
          setForm(nextForm);
          setInitialForm(nextForm);
          setLoadedId(String(loaded.id));
        }
      })
      .catch((requestError) => {
        if (active) {
          setSettings(null);
          setLoadedId(String(id));
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Unable to load Website Settings."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const clearSelectedFiles = () => {
    updateLogoPreview(null);
    updateFaviconPreview(null);
    setLogo(null);
    setFavicon(null);
    setEditorVersion((version) => version + 1);
    setFileInputVersion((version) => version + 1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const formData = new FormData();
      [
        "website_name",
        "website_name_en",
        "tag_line_hi",
        "tag_line_en",
        "address_hi",
        "address_en",
        "last_updated_on",
      ].forEach((field) => formData.append(field, form[field] || ""));
      if (logo) {
        formData.append("logo", logo);
        formData.append("logo_upload_requested", "true");
      }
      if (favicon) {
        formData.append("favicon", favicon);
        formData.append("favicon_upload_requested", "true");
      }
      if (adminLogo) {
        formData.append("admin_logo", adminLogo);
      }

      const response = await updateWebsiteSettings(id, formData);
      const savedLogo = response.data.logo;
      const savedFooterLogo = response.data.favicon;
      if (logo && (!savedLogo || savedLogo === settings.logo)) {
        throw new Error("The server did not confirm that the replacement logo was saved.");
      }
      if (
        favicon &&
        (!savedFooterLogo || savedFooterLogo === settings.favicon)
      ) {
        throw new Error("The server did not confirm that the replacement footer logo was saved.");
      }

      let loaded = response.data;
      if (logo || favicon) {
        const refreshedSettings = await fetchWebsiteSettingsById(id);
        loaded = refreshedSettings.data;
        if (logo && loaded.logo !== savedLogo) {
          throw new Error("The replacement logo could not be verified after saving.");
        }
        if (favicon && loaded.favicon !== savedFooterLogo) {
          throw new Error("The replacement footer logo could not be verified after saving.");
        }
        if (logo && loaded.favicon !== settings.favicon) {
          throw new Error("The header logo update unexpectedly changed the footer logo.");
        }
        if (favicon && loaded.logo !== settings.logo) {
          throw new Error("The footer logo update unexpectedly changed the header logo.");
        }
      }

      const nextForm = getEditForm(loaded);
      setSettings(loaded);
      setForm(nextForm);
      setInitialForm(nextForm);
      clearSelectedFiles();
      setNotice(response.message || "Data successfully submitted.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to update Website Settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setForm(initialForm);
    clearSelectedFiles();
    setError("");
    setNotice("");
  };

  if (loading || (loadedId && loadedId !== String(id))) {
    return (
      <ModulePageLayout>
        <div className="user-management-page">
          <ModulePageHeader title="Edit Website Setting" />
          <div className="user-loading" role="status">Loading Website Settings...</div>
        </div>
      </ModulePageLayout>
    );
  }

  if (!settings) {
    return (
      <ModulePageLayout>
        <div className="user-management-page">
          <ModulePageHeader
            title="Edit Website Setting"
            actions={
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate("/admin/menu/3")}
              >
                Back
              </Button>
            }
          />
          <div className="user-alert user-alert-error" role="alert">
            {error || "Website Settings could not be loaded."}
          </div>
        </div>
      </ModulePageLayout>
    );
  }

  const savedLogo = getPublicAssetPath("uploads/logo", settings.logo);
  const savedFavicon = getPublicAssetPath("uploads/logo", settings.favicon);
  const savedAdminLogo = getPublicAssetPath("uploads/logo", settings.admin_logo);

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <ModulePageHeader
          title="Edit Website Setting"
          description="Update the saved branding and public website content."
        />
        {error && <div className="user-alert user-alert-error" role="alert">{error}</div>}
        {notice && <div className="user-alert user-alert-success" role="status">{notice}</div>}

        <section className="user-form-card">
          <div className="user-form-heading">
            <div>
              <h2>Edit Website Setting</h2>
              <p>Changes are saved to the existing Website Settings record.</p>
            </div>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="user-form-grid">
              <div className="user-form-field">
                <label htmlFor="website-name-hi">Website Name (Hindi) <span>*</span></label>
                <input
                  id="website-name-hi"
                  value={form.website_name}
                  onChange={(event) => setForm((current) => ({ ...current, website_name: event.target.value }))}
                  maxLength={100}
                  disabled={saving}
                  required
                />
              </div>
              <div className="user-form-field">
                <label htmlFor="website-name-en">Website Name (English) <span>*</span></label>
                <input
                  id="website-name-en"
                  value={form.website_name_en}
                  onChange={(event) => setForm((current) => ({ ...current, website_name_en: event.target.value }))}
                  maxLength={200}
                  disabled={saving}
                  required
                />
              </div>
              <div className="user-form-field">
                <label htmlFor="tag-line-hi">Tag Line (Hindi)</label>
                <input
                  id="tag-line-hi"
                  value={form.tag_line_hi}
                  onChange={(event) => setForm((current) => ({ ...current, tag_line_hi: event.target.value }))}
                  maxLength={100}
                  disabled={saving}
                />
              </div>
              <div className="user-form-field">
                <label htmlFor="tag-line-en">Tag Line (English)</label>
                <input
                  id="tag-line-en"
                  value={form.tag_line_en}
                  onChange={(event) => setForm((current) => ({ ...current, tag_line_en: event.target.value }))}
                  maxLength={100}
                  disabled={saving}
                />
              </div>
              <div className="user-form-field">
                <label htmlFor="website-logo">Header Logo</label>
                <input
                  key={`logo-input-${fileInputVersion}`}
                  id="website-logo"
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(event) => {
                    const file = event.target.files?.[0] || null;
                    setLogo(file);
                    updateLogoPreview(file);
                  }}
                  disabled={saving}
                />
                <img
                  className="website-settings-image-preview"
                  src={logoPreview || savedLogo || "/assets/images/logo.png"}
                  alt="Header logo preview"
                />
              </div>
              <div className="user-form-field">
                <label htmlFor="website-favicon">Footer Logo</label>
                <input
                  key={`favicon-input-${fileInputVersion}`}
                  id="website-favicon"
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(event) => {
                    const file = event.target.files?.[0] || null;
                    setFavicon(file);
                    updateFaviconPreview(file);
                  }}
                  disabled={saving}
                />
                <img
                  className="website-settings-image-preview"
                  src={faviconPreview || savedFavicon || "/assets/images/logo-footer.png"}
                  alt="Footer logo preview"
                />
              </div>

              <div className="website-settings-field">
                <label htmlFor="website-admin-logo">Admin CMS Logo</label>
                <input
                  key={`admin-logo-input-${fileInputVersion}`}
                  id="website-admin-logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(event) => {
                    const file = event.target.files?.[0] || null;
                    setAdminLogo(file);
                    updateAdminLogoPreview(file);
                  }}
                />
                <img
                  className="website-settings-image-preview"
                  src={adminLogoPreview || savedAdminLogo || "/logo.png"}
                  alt="Admin CMS logo preview"
                  style={{ objectFit: "contain" }}
                />
              </div>
            </div>

            <div className="website-settings-editors">
              <RichTextEditor
                key={`address-hi-${editorVersion}`}
                label="Description (Hindi)"
                required
                readOnly={saving}
                imageUploadUrl={getWebsiteSettingsImageUploadUrl()}
                imageUploadMessageType="cms-website-settings-image-upload"
                imageUploadPathPrefix="/uploads/media/"
                fileUploadUrl={getWebsiteSettingsFileUploadUrl()}
                fileUploadMessageType="cms-website-settings-file-upload"
                fileUploadPathPrefix="/uploads/files/"
                fetchImages={fetchWebsiteSettingsImages}
                fetchFiles={fetchWebsiteSettingsFiles}
                value={form.address_hi}
                onChange={(value) => setForm((current) => ({ ...current, address_hi: value }))}
              />
              <RichTextEditor
                key={`address-en-${editorVersion}`}
                label="Description (English)"
                required
                readOnly={saving}
                imageUploadUrl={getWebsiteSettingsImageUploadUrl()}
                imageUploadMessageType="cms-website-settings-image-upload"
                imageUploadPathPrefix="/uploads/media/"
                fileUploadUrl={getWebsiteSettingsFileUploadUrl()}
                fileUploadMessageType="cms-website-settings-file-upload"
                fileUploadPathPrefix="/uploads/files/"
                fetchImages={fetchWebsiteSettingsImages}
                fetchFiles={fetchWebsiteSettingsFiles}
                value={form.address_en}
                onChange={(value) => setForm((current) => ({ ...current, address_en: value }))}
              />
            </div>

            <input type="hidden" name="last_updated_on" value={form.last_updated_on || ""} />
            <div className="user-form-actions">
              <Button type="submit" loading={saving} disabled={saving}>
                Update
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={handleReset}
              >
                Clear
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() => navigate("/admin/menu/3")}
              >
                Back
              </Button>
            </div>
          </form>
        </section>
      </div>
    </ModulePageLayout>
  );
}
