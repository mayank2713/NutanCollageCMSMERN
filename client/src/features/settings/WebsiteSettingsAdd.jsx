import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import { createWebsiteSettings } from "../../services/settingsService";
import "../../styles/user-management.css";
import "../../styles/website-settings.css";

const LEGACY_DATE_PATTERN =
  "(0[1-9]|[1-2][0-9]|3[0-1])-(0[1-9]|1[0-2])-[0-9]{4}";

export default function WebsiteSettingsAdd() {
  const navigate = useNavigate();
  const [lastUpdatedOn, setLastUpdatedOn] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await createWebsiteSettings({
        last_updated_on: lastUpdatedOn,
      });
      setNotice(response.message || "Data successfully submitted.");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to add Website Settings."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModulePageLayout>
      <div className="user-management-page">
        <ModulePageHeader
          title="Add Website Setting"
          description="Create the initial Website Settings record."
        />
        {error && <div className="user-alert user-alert-error" role="alert">{error}</div>}
        {notice && <div className="user-alert user-alert-success" role="status">{notice}</div>}

        <section className="user-form-card">
          <div className="user-form-heading">
            <div>
              <h2>Add Website Setting</h2>
              <p>The original add screen creates the configuration date only.</p>
            </div>
          </div>
          <form onSubmit={submit}>
            <div className="user-form-grid">
              <div className="user-form-field">
                <label htmlFor="website-settings-last-updated">
                  Last Updated On <span>*</span>
                </label>
                <input
                  id="website-settings-last-updated"
                  name="last_updated_on"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="DD-MM-YYYY"
                  pattern={LEGACY_DATE_PATTERN}
                  title="Enter a date in DD-MM-YYYY format."
                  value={lastUpdatedOn}
                  onChange={(event) => setLastUpdatedOn(event.target.value)}
                  disabled={saving}
                  required
                />
              </div>
            </div>
            <div className="user-form-actions">
              <Button type="submit" loading={saving} disabled={saving}>
                Submit
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() => {
                  setLastUpdatedOn("");
                  setError("");
                  setNotice("");
                }}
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
