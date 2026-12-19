import { useCallback, useEffect, useState } from "react";
import { RotateCw, Save } from "lucide-react";
import Button from "../../components/common/Button";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import {
  fetchManageModuleRecords,
  updateManageModuleRecord,
} from "../../services/manageModuleService";
import "../../styles/menu-module.css";
import "../../styles/manage-module-management.css";
import "./social-links-management.css";

function responseMessage(error) {
  return error.response?.data?.message || error.message || "The request failed.";
}

function SocialLinksManagement() {
  const [records, setRecords] = useState([]);
  const [links, setLinks] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    fetchManageModuleRecords("social-links", { page: 1, limit: 100 })
      .then((response) => {
        if (!active) return;
        const loaded = response.data.data || [];
        setRecords(loaded);
        setLinks(Object.fromEntries(
          loaded.map((record) => [record.id, record.link || ""])
        ));
      })
      .catch((requestError) => {
        if (active) setError(responseMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetchManageModuleRecords("social-links", {
        page: 1,
        limit: 100,
      });
      const loaded = response.data.data || [];
      setRecords(loaded);
      setLinks(Object.fromEntries(
        loaded.map((record) => [record.id, record.link || ""])
      ));
    } catch (requestError) {
      setError(responseMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  function updateLink(id, value) {
    setLinks((current) => ({ ...current, [id]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    let saved = 0;

    try {
      for (const record of records) {
        const payload = new FormData();
        payload.set("link", links[record.id] ?? "");
        await updateManageModuleRecord("social-links", record.id, payload);
        saved += 1;
      }

      setSuccess("Social links successfully updated.");
      await loadRecords();
    } catch (requestError) {
      setError(saved
        ? `Some links were saved before the request failed (${saved}/${records.length}). Refresh to check the saved values. ${responseMessage(requestError)}`
        : responseMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModulePageLayout>
      <div className="menu-module-page social-links-page">
        <ModulePageHeader
          title="Social Links"
          description="Update the social links shown on the public website."
          actions={
            <Button
              type="button"
              variant="secondary"
              onClick={loadRecords}
              disabled={loading || saving}
              icon={<RotateCw size={15} aria-hidden="true" />}
            >
              Refresh
            </Button>
          }
        />
        {error && <div className="menu-module-alert error" role="alert">{error}</div>}
        {success && <div className="menu-module-alert success" role="status">{success}</div>}

        <section className="menu-module-form-card">
          <div className="social-links-heading">
            <h2>Social Link Settings</h2>
            <p>{records.length} configured link(s)</p>
          </div>
          {loading ? (
            <div className="menu-module-state" role="status">Loading social links...</div>
          ) : records.length === 0 ? (
            <div className="menu-module-state">No social links are configured.</div>
          ) : (
            <form className="social-links-form" onSubmit={handleSubmit}>
              {records.map((record) => (
                <div className="social-links-field" key={record.id}>
                  <label htmlFor={`social-link-${record.id}`}>{record.name}</label>
                  <input
                    id={`social-link-${record.id}`}
                    type="text"
                    value={links[record.id] ?? ""}
                    placeholder="Enter your social link here"
                    onChange={(event) => updateLink(record.id, event.target.value)}
                    disabled={saving}
                  />
                </div>
              ))}
              <div className="social-links-actions">
                <Button
                  type="submit"
                  loading={saving}
                  disabled={saving || loading}
                  icon={<Save size={16} aria-hidden="true" />}
                >
                  Submit
                </Button>
              </div>
            </form>
          )}
        </section>
      </div>
    </ModulePageLayout>
  );
}

export default SocialLinksManagement;
