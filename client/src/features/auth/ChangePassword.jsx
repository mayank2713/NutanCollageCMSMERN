import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { getCaptcha } from "../../services/authService";
import { changeOwnPassword } from "../../services/profileService";
import "../../styles/profile.css";

const EMPTY_FIELDS = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function PasswordField({
  label,
  name,
  autoComplete,
  value,
  error,
  onChange,
}) {
  return (
    <div className="profile-field change-password-field">
      <label htmlFor={name}>
        {label} <span className="required-star"> *</span>
      </label>
      <input
        id={name}
        type="password"
        name={name}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        maxLength={20}
        minLength={name === "newPassword" ? 6 : undefined}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        className="profile-input"
      />
      {error && (
        <div className="profile-field-error" id={`${name}-error`}>
          {error}
        </div>
      )}
    </div>
  );
}

function ChangePassword() {
  const { admin, completePasswordChange } = useAuth();
  const navigate = useNavigate();
  const mustChangePassword = admin?.must_change_password === true;
  const [form, setForm] = useState(EMPTY_FIELDS);
  const [captcha, setCaptcha] = useState("");
  const [captchaImage, setCaptchaImage] = useState("");
  const [captchaError, setCaptchaError] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refreshCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    setCaptchaError("");
    setCaptcha("");

    try {
      const response = await getCaptcha();
      const image = response?.data?.image;
      if (!response?.success || !image) {
        throw new Error(response?.message || "Unable to load security code.");
      }
      setCaptchaImage(image);
    } catch (loadError) {
      setCaptchaImage("");
      setCaptchaError(
        loadError.response?.data?.message ||
          loadError.message ||
          "Unable to load security code. Please refresh."
      );
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getCaptcha()
      .then((response) => {
        const image = response?.data?.image;
        if (!response?.success || !image) {
          throw new Error(response?.message || "Unable to load security code.");
        }
        if (active) setCaptchaImage(image);
      })
      .catch((loadError) => {
        if (active) {
          setCaptchaError(
            loadError.response?.data?.message ||
              loadError.message ||
              "Unable to load security code. Please refresh."
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setFieldErrors((previous) => ({ ...previous, [name]: "" }));
    setError("");
    setNotice("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    let redirected = false;
    setSubmitting(true);
    setFieldErrors({});
    setError("");
    setNotice("");

    try {
      const response = await changeOwnPassword({
        ...form,
        captcha: captcha.trim(),
      });

      if (!response?.success) {
        throw new Error(response?.message || "Unable to update password.");
      }

      if (
        mustChangePassword &&
        response.data?.must_change_password !== false
      ) {
        throw new Error(
          "The server did not confirm that the required password change is complete."
        );
      }

      setForm(EMPTY_FIELDS);
      if (mustChangePassword) {
        completePasswordChange();
        redirected = true;
        navigate("/admin/dashboard", { replace: true });
        return;
      }

      setNotice(response.message || "Password successfully updated.");
    } catch (submitError) {
      setError(
        submitError.response?.data?.message ||
          submitError.message ||
          "Unable to update password."
      );
      setFieldErrors(submitError.response?.data?.errors || {});
    } finally {
      setSubmitting(false);
      if (!redirected) await refreshCaptcha();
    }
  };

  return (
    <div className="profile-page change-password-page">
      <div className="profile-breadcrumb">
        Home <span>›</span> Change Password <span>›</span> View
      </div>

      {error && (
        <div className="profile-message profile-message-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="profile-message profile-message-success" role="status">
          {notice}
        </div>
      )}

      <section className="profile-panel">
        <div className="profile-panel-heading change-password-heading">
          {mustChangePassword
            ? "SET YOUR NEW PASSWORD"
            : "CHANGE PASSWORD"}
        </div>
        <form className="profile-form" onSubmit={handleSubmit}>
          <div className="change-password-fields">
            <PasswordField
              label={
                mustChangePassword
                  ? "Temporary / Current Password"
                  : "Current Password"
              }
              name="currentPassword"
              autoComplete="current-password"
              value={form.currentPassword}
              error={fieldErrors.currentPassword}
              onChange={handleChange}
            />
            <PasswordField
              label="New Password"
              name="newPassword"
              autoComplete="new-password"
              value={form.newPassword}
              error={fieldErrors.newPassword}
              onChange={handleChange}
            />
            <PasswordField
              label="Confirm Password"
              name="confirmPassword"
              autoComplete="new-password"
              value={form.confirmPassword}
              error={fieldErrors.confirmPassword}
              onChange={handleChange}
            />
          </div>

          <p className="change-password-policy">
            Passwords must be 6–20 characters and include at least one
            uppercase letter, one lowercase letter and one number.
          </p>

          <div className="profile-security">
            <button
              type="button"
              className="security-refresh"
              title="Refresh security code"
              aria-label="Refresh security code"
              onClick={() => void refreshCaptcha()}
              disabled={captchaLoading}
            >
              <RefreshCw size={15} />
            </button>
            {captchaImage && (
              <img
                className="profile-captcha-image"
                src={captchaImage}
                alt="Security code challenge"
              />
            )}
            {captchaError && (
              <div className="profile-field-error" role="alert">
                {captchaError}
              </div>
            )}
            <div className="security-input-row">
              <label htmlFor="passwordCaptcha">
                Security Code <span className="required-star"> *</span>
              </label>
              <input
                id="passwordCaptcha"
                type="text"
                value={captcha}
                onChange={(event) => setCaptcha(event.target.value)}
                autoComplete="off"
                required
                className="profile-input security-input"
              />
            </div>
          </div>

          <div className="profile-form-footer">
            <button
              type="submit"
              className="profile-submit"
              disabled={submitting || captchaLoading || !captchaImage}
            >
              {submitting
                ? "Updating…"
                : mustChangePassword
                  ? "Set Password"
                  : "Update"}
            </button>
            <button
              type="reset"
              className="change-password-clear"
              onClick={() => {
                setForm(EMPTY_FIELDS);
                setCaptcha("");
                setFieldErrors({});
                setError("");
                setNotice("");
              }}
            >
              Clear
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default ChangePassword;
