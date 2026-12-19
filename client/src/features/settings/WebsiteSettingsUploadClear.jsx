import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import {
  clearWebsiteSettingsUpload,
  fetchWebsiteSettingsUploads,
} from "../../services/settingsService";
import "../../styles/user-management.css";
import "../../styles/website-settings.css";

export default function WebsiteSettingsUploadClear() {
  const navigate = useNavigate();
  const [uploads, setUploads] = useState([]);
  const [selectedName, setSelectedName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchWebsiteSettingsUploads()
      .then((response) => {
        if (active) {
          if (!Array.isArray(response.data)) {
            throw new Error("Upload inventory response is invalid.");
          }
          setUploads(response.data);
          setSelectedName(response.data[0]?.name || "");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Unable to load uploaded files."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const submit = async (event) => {
    event.preventDefault();
    const selected = uploads.find((item) => item.name === selectedName);
    if (!selected) {
      setError("Select an upload file or folder to clear.");
      return;
    }

    const confirmed = window.confirm(
      `Permanently clear "${selected.name}" and its contents? This may break links from other modules and cannot be undone.`
    );
    if (!confirmed) return;

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await clearWebsiteSettingsUpload(selected.name);
      setNotice(response.message || "Upload data cleared successfully.");
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to clear upload data."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <ModulePageHeader
          title="Clear Upload Data"
          description="Remove a selected upload file or directory from the managed uploads folder."
        />
        {error && <div className="user-alert user-alert-error" role="alert">{error}</div>}
        {notice && <div className="user-alert user-alert-success" role="status">{notice}</div>}

        <section className="user-form-card">
          <div className="user-form-heading">
            <div>
              <h2>Clear Upload Data</h2>
              <p>
                Selected files and folders are permanently deleted. References from
                Website Settings or other modules are not changed.
              </p>
            </div>
          </div>
          {loading ? (
            <div className="user-loading" role="status">Loading uploaded files...</div>
          ) : error && uploads.length === 0 ? (
            <div className="user-empty">
              <h3>Upload inventory could not be loaded.</h3>
              <p>Correct the request error before continuing.</p>
              <Button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setError("");
                  setReloadKey((key) => key + 1);
                }}
              >
                Retry
              </Button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <div className="website-settings-clear-form">
                <div className="user-form-field">
                  <label htmlFor="settings-upload-entry">Upload file or folder <span>*</span></label>
                  <select
                    id="settings-upload-entry"
                    value={selectedName}
                    onChange={(event) => setSelectedName(event.target.value)}
                    disabled={busy || uploads.length === 0}
                    required
                  >
                    <option value="">-- Select upload data --</option>
                    {uploads.map((upload) => (
                      <option key={upload.name} value={upload.name}>
                        {upload.name} ({upload.type})
                      </option>
                    ))}
                  </select>
                </div>
                {uploads.length === 0 && (
                  <p className="user-form-hint">No uploaded files or folders are available.</p>
                )}
              </div>
              <div className="user-form-actions">
                <Button type="submit" loading={busy} disabled={busy || uploads.length === 0}>
                  Submit
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => {
                    setSelectedName("");
                    setError("");
                    setNotice("");
                  }}
                >
                  Clear
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => navigate("/admin/menu/3")}
                >
                  Back
                </Button>
              </div>
            </form>
          )}
        </section>
      </div>
    </ModulePageLayout>
  );
}
