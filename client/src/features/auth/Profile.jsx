import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, RefreshCw } from "lucide-react";
import { getCaptcha } from "../../services/authService";
import {
  fetchOwnProfile,
  requestOwnMobileOtp,
  updateOwnProfile,
  verifyOwnMobileOtp,
} from "../../services/profileService";
import "../../styles/profile.css";

const EMPTY_PROFILE = {
  role: "",
  designation: "",
  username: "",
  fname: "",
  lname: "",
  email: "",
  alternate_emailid: "",
  mob: "",
  alternate_mob: "",
  department: "",
  mobileVerified: false,
};

function ProfileField({
  label,
  name,
  value,
  type = "text",
  readOnly = false,
  disabled = false,
  required = false,
  minLength,
  maxLength,
  inputMode,
  placeholder = "",
  fieldErrors,
  onChange,
}) {
  const fieldError = fieldErrors[name];

  return (
    <div className="profile-field">
      <label htmlFor={name}>
        {label}
        {required && <span className="required-star"> *</span>}
      </label>
      <input
        id={name}
        type={type}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        readOnly={readOnly}
        disabled={disabled}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        inputMode={inputMode}
        placeholder={placeholder}
        aria-invalid={Boolean(fieldError)}
        aria-describedby={fieldError ? `${name}-error` : undefined}
        className={
          readOnly || disabled
            ? "profile-input readonly"
            : "profile-input"
        }
      />
      {fieldError && (
        <div className="profile-field-error" id={`${name}-error`}>
          {fieldError}
        </div>
      )}
    </div>
  );
}

function Profile() {
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [profileOpen, setProfileOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [securityCode, setSecurityCode] = useState("");
  const [captchaImage, setCaptchaImage] = useState("");
  const [captchaError, setCaptchaError] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [otpNotice, setOtpNotice] = useState("");

  const refreshCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    setCaptchaError("");
    setSecurityCode("");

    try {
      const response = await getCaptcha();
      const image = response?.data?.image;
      if (!response?.success || !image) {
        throw new Error(response?.message || "Unable to load security code.");
      }
      setCaptchaImage(image);
    } catch (captchaLoadError) {
      setCaptchaImage("");
      setCaptchaError(
        captchaLoadError.response?.data?.message ||
          captchaLoadError.message ||
          "Unable to load security code. Please refresh."
      );
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchOwnProfile()
      .then((data) => {
        if (active && data) {
          setProfile({ ...EMPTY_PROFILE, ...data });
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError.response?.data?.message ||
              "Unable to load your profile."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshCaptcha]);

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
      .catch((captchaLoadError) => {
        if (active) {
          setCaptchaError(
            captchaLoadError.response?.data?.message ||
              captchaLoadError.message ||
              "Unable to load security code. Please refresh."
          );
        }
      })
      .finally(() => {
        if (active) setCaptchaLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((previous) => ({ ...previous, [name]: value }));
    setFieldErrors((previous) => ({ ...previous, [name]: "" }));
    setError("");
    setNotice("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    setFieldErrors({});

    try {
      const response = await updateOwnProfile({
        ...profile,
        captcha: securityCode.trim(),
      });

      if (!response?.success || !response?.data?.profile) {
        throw new Error(response?.message || "Profile update failed.");
      }

      setProfile({ ...EMPTY_PROFILE, ...response.data.profile });
      setNotice(response.message || "Profile successfully updated.");
      setOtp("");
      setOtpSent(false);
    } catch (saveError) {
      setError(
        saveError.response?.data?.message ||
          saveError.message ||
          "Unable to update your profile."
      );
      setFieldErrors(saveError.response?.data?.errors || {});
    } finally {
      setSaving(false);
      await refreshCaptcha();
    }
  };

  const handleRequestOtp = async () => {
    setOtpBusy(true);
    setOtpError("");
    setOtpNotice("");

    try {
      const response = await requestOwnMobileOtp();
      if (!response?.success) {
        throw new Error(response?.message || "Unable to request a verification code.");
      }

      setOtpSent(true);
      setOtpNotice(response.message);
    } catch (requestError) {
      setOtpError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Unable to request a verification code."
      );
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    setOtpBusy(true);
    setOtpError("");
    setOtpNotice("");

    try {
      const response = await verifyOwnMobileOtp(otp.trim());
      if (!response?.success || !response?.data?.profile) {
        throw new Error(response?.message || "Mobile verification failed.");
      }

      setProfile({ ...EMPTY_PROFILE, ...response.data.profile });
      setOtp("");
      setOtpSent(false);
      setOtpNotice(response.message || "Mobile number successfully verified.");
    } catch (verifyError) {
      setOtpError(
        verifyError.response?.data?.message ||
          verifyError.message ||
          "Unable to verify the mobile number."
      );
    } finally {
      setOtpBusy(false);
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-breadcrumb">
        Home <span>›</span> Profile <span>›</span> View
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
        <button
          type="button"
          className="profile-panel-heading"
          onClick={() => setProfileOpen((previous) => !previous)}
          aria-expanded={profileOpen}
        >
          <span>VIEW PROFILE DETAILS</span>
          {profileOpen ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </button>

        {profileOpen && (
          <form onSubmit={handleSubmit} className="profile-form">
            {loading ? (
              <p className="profile-loading" role="status">
                Loading profile…
              </p>
            ) : (
              <>
                <div className="profile-grid">
                  <div className="profile-column">
                    <ProfileField
                      label="User Level/Role"
                      name="role"
                      value={profile.role}
                      readOnly
                      fieldErrors={fieldErrors}
                      onChange={handleChange}
                    />
                    <ProfileField
                      label="Username"
                      name="username"
                      value={profile.username}
                      readOnly
                      fieldErrors={fieldErrors}
                      onChange={handleChange}
                    />
                    <ProfileField
                      label="Last Name"
                      name="lname"
                      value={profile.lname}
                      required
                      minLength={3}
                      maxLength={60}
                      fieldErrors={fieldErrors}
                      onChange={handleChange}
                    />
                    <ProfileField
                      label="Alternate email id"
                      name="alternate_emailid"
                      type="email"
                      value={profile.alternate_emailid}
                      maxLength={60}
                      fieldErrors={fieldErrors}
                      onChange={handleChange}
                    />
                    <ProfileField
                      label="Alternate Mobile"
                      name="alternate_mob"
                      type="tel"
                      value={profile.alternate_mob}
                      inputMode="numeric"
                      maxLength={10}
                      fieldErrors={fieldErrors}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="profile-column">
                    <ProfileField
                      label="Designation"
                      name="designation"
                      value={profile.designation}
                      readOnly
                      fieldErrors={fieldErrors}
                      onChange={handleChange}
                    />
                    {profile.department && (
                      <ProfileField
                        label="Department Name"
                        name="department"
                        value={profile.department}
                        readOnly
                        fieldErrors={fieldErrors}
                        onChange={handleChange}
                      />
                    )}
                    <ProfileField
                      label="First Name"
                      name="fname"
                      value={profile.fname}
                      required
                      minLength={3}
                      maxLength={60}
                      fieldErrors={fieldErrors}
                      onChange={handleChange}
                    />
                    <ProfileField
                      label="Email"
                      name="email"
                      type="email"
                      value={profile.email}
                      disabled={Boolean(profile.email)}
                      required={!profile.email}
                      maxLength={60}
                      fieldErrors={fieldErrors}
                      onChange={handleChange}
                    />
                    <ProfileField
                      label="Mobile"
                      name="mob"
                      type="tel"
                      value={profile.mob}
                      disabled={Boolean(profile.mob)}
                      required={!profile.mob}
                      inputMode="numeric"
                      maxLength={10}
                      fieldErrors={fieldErrors}
                      onChange={handleChange}
                    />
                  </div>
                </div>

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
                    <label htmlFor="securityCode">
                      Security Code
                      <span className="required-star"> *</span>
                    </label>
                    <input
                      id="securityCode"
                      type="text"
                      name="securityCode"
                      value={securityCode}
                      onChange={(event) => setSecurityCode(event.target.value)}
                      placeholder="Enter security code"
                      className="profile-input security-input"
                      autoComplete="off"
                      required
                    />
                  </div>
                </div>

                <div className="profile-form-footer">
                  <button
                    type="submit"
                    className="profile-submit"
                    disabled={saving || captchaLoading || !captchaImage}
                  >
                    {saving ? "Saving…" : profile.isNewUser === 0 ? "Verify & Submit" : "Submit"}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </section>

      <section className="profile-panel mobile-panel">
        <button
          type="button"
          className="profile-panel-heading"
          onClick={() => setMobileOpen((previous) => !previous)}
          aria-expanded={mobileOpen}
        >
          <span>MOBILE NUMBER</span>
          {mobileOpen ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </button>

        {mobileOpen && (
          <div className="mobile-verification">
            <div className="mobile-verification-label">Mobile (मोबाइल)</div>
            <div className="mobile-verification-value">
              <span className="registered-mobile">
                {profile.mob || "Not available"}
              </span>
              {profile.mobileVerified ? (
                <span className="verification-verified">Verified</span>
              ) : (
                <span className="verification-pending">Not Verified</span>
              )}
            </div>

            {profile.mob && !profile.mobileVerified && (
              <div className="profile-otp-actions">
                <button
                  type="button"
                  className="profile-otp-request"
                  onClick={handleRequestOtp}
                  disabled={otpBusy}
                >
                  {otpBusy ? "Please wait…" : otpSent ? "Resend OTP" : "Get OTP"}
                </button>

                {otpSent && (
                  <form className="profile-otp-form" onSubmit={handleVerifyOtp}>
                    <label htmlFor="mobileOtp">Enter OTP</label>
                    <input
                      id="mobileOtp"
                      type="password"
                      value={otp}
                      onChange={(event) =>
                        setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                    />
                    <button type="submit" disabled={otpBusy || otp.length !== 6}>
                      Verify Mobile OTP
                    </button>
                  </form>
                )}
              </div>
            )}

            {otpError && (
              <div className="profile-message profile-message-error" role="alert">
                {otpError}
              </div>
            )}
            {otpNotice && (
              <div className="profile-message profile-message-success" role="status">
                {otpNotice}
              </div>
            )}
            <div className="mobile-verification-divider" />
          </div>
        )}
      </section>
    </div>
  );
}

export default Profile;
