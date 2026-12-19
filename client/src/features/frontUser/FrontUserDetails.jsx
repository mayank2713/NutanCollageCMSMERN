import { useEffect, useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../../components/common/Button";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import { fetchFrontUser, updateFrontUser } from "../../services/frontUserService";
import "../../styles/menu-module.css";
import "./front-user.css";

function responseMessage(error) {
  return error.response?.data?.message || error.message || "The request failed.";
}

function verificationLabel(status) {
  return Number(status) === 1 ? "Verified" : "Unverified";
}

function FrontUserDetails() {
  const { userId } = useParams();
  return <FrontUserDetailsPage key={userId} userId={userId} />;
}

function FrontUserDetailsPage({ userId }) {
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [form, setForm] = useState({ email: "", mobile: "", status: "0" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    fetchFrontUser(userId)
      .then((response) => {
        if (!active) return;
        const user = response.data.data;
        setRecord(user);
        setForm({
          email: user.user_email || "",
          mobile: user.user_mobile || "",
          status: String(user.status ?? 0),
        });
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
  }, [userId]);

  function setField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!window.confirm("Do you really want to proceed?")) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await updateFrontUser(userId, form);
      setSuccess(response.data.message || "User details successfully updated.");
      setRecord(response.data.data);
      setForm({
        email: response.data.data.user_email || "",
        mobile: response.data.data.user_mobile || "",
        status: String(response.data.data.status ?? 0),
      });
      try {
        const refreshed = await fetchFrontUser(userId);
        setRecord(refreshed.data.data);
      } catch (refreshError) {
        setError(`Update succeeded, but refreshed values could not be loaded. ${responseMessage(refreshError)}`);
      }
    } catch (requestError) {
      setError(responseMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModulePageLayout>
      <div className="menu-module-page front-user-page">
        <ModulePageHeader
          title="Show User"
          description="Review the authorized person's contact information and account status."
          actions={
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/admin/menu/297")}
              icon={<ArrowLeft size={16} aria-hidden="true" />}
            >
              Back
            </Button>
          }
        />
        {error && <div className="menu-module-alert error" role="alert">{error}</div>}
        {success && <div className="menu-module-alert success" role="status">{success}</div>}

        {loading ? (
          <div className="menu-module-state" role="status">Loading user details...</div>
        ) : record ? (
          <form className="menu-module-form-card front-user-detail-form" onSubmit={handleSubmit}>
            <fieldset className="front-user-fieldset">
              <legend>Authorised Person</legend>
              <div className="front-user-detail-grid">
                <div className="menu-module-field">
                  <label htmlFor="front-user-name">Name</label>
                  <input
                    id="front-user-name"
                    type="text"
                    value={record.name || ""}
                    placeholder={record.nameEncrypted ? "Unavailable (legacy encrypted value)" : "—"}
                    readOnly
                  />
                  {record.nameEncrypted && (
                    <small>The legacy SQL decryption function is not available in this environment.</small>
                  )}
                </div>
                <div className="menu-module-field">
                  <label htmlFor="front-user-email">Email Id <span>*</span></label>
                  <input
                    id="front-user-email"
                    type="email"
                    value={form.email}
                    onChange={(event) => setField("email", event.target.value)}
                    minLength={2}
                    maxLength={50}
                    required
                    disabled={saving}
                  />
                  <small>{verificationLabel(record.user_email_verification_status)}</small>
                </div>
                <div className="menu-module-field">
                  <label htmlFor="front-user-mobile">Mobile Number <span>*</span></label>
                  <input
                    id="front-user-mobile"
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]{10}"
                    maxLength={10}
                    value={form.mobile}
                    onChange={(event) => setField("mobile", event.target.value)}
                    required
                    disabled={saving}
                  />
                  <small>{verificationLabel(record.user_mobile_verification_status)}</small>
                </div>
                <div className="menu-module-field">
                  <label htmlFor="front-user-code">User Code</label>
                  <input id="front-user-code" type="text" value={record.username || ""} readOnly />
                </div>
              </div>
            </fieldset>

            <fieldset className="front-user-fieldset">
              <legend>Current Status</legend>
              <div className="front-user-detail-grid">
                <div className="menu-module-field">
                  <label>Current status</label>
                  <input
                    type="text"
                    value={{
                      0: "Pending",
                      1: "Active",
                      2: "Rejected",
                      3: "Inactive",
                    }[Number(record.status)] || "—"}
                    readOnly
                  />
                </div>
                <div className="menu-module-field">
                  <label htmlFor="front-user-status">Status <span>*</span></label>
                  <select
                    id="front-user-status"
                    value={form.status}
                    onChange={(event) => setField("status", event.target.value)}
                    required
                    disabled={saving}
                  >
                    <option value="0">Pending</option>
                    <option value="1">Approve/Active</option>
                  </select>
                </div>
              </div>
            </fieldset>

            <div className="front-user-form-actions">
              <Button
                type="submit"
                loading={saving}
                disabled={saving}
                icon={<Save size={16} aria-hidden="true" />}
              >
                Submit
              </Button>
            </div>
          </form>
        ) : (
          <div className="menu-module-state" role="alert">
            {error || "User record not found."}
          </div>
        )}
      </div>
    </ModulePageLayout>
  );
}

export default FrontUserDetails;
