
import { useState } from "react";
import { ChevronDown, ChevronUp, RefreshCw } from "lucide-react";

function Profile() {
  const [profileOpen, setProfileOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(true);

  const [formData, setFormData] = useState({
    designation: "",
    username: "",
    firstName: "",
    lastName: "",
    email: "",
    alternateEmail: "",
    mobile: "",
    alternateMobile: "",
    securityCode: "",
  });

  // Will be populated from the backend later
  const [mobileVerified] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    alert("Profile API is not connected yet. Saving will be implemented next.");
  };

  const ProfileField = ({
    label,
    name,
    value,
    readOnly = false,
    required = false,
    placeholder = "",
  }) => (
    <div className="profile-field">
      <label htmlFor={name}>
        {label}
        {required && <span className="required-star"> *</span>}
      </label>

      <input
        id={name}
        type="text"
        name={name}
        value={value}
        onChange={handleChange}
        readOnly={readOnly}
        required={required}
        placeholder={placeholder}
        className={readOnly ? "profile-input readonly" : "profile-input"}
      />
    </div>
  );

  return (
    <div className="profile-page">

      {/* Breadcrumb */}
      <div className="profile-breadcrumb">
        Home <span>›</span> Profile <span>›</span> View
      </div>

      {/* Profile Details */}
      <section className="profile-panel">

        <button
          type="button"
          className="profile-panel-heading"
          onClick={() => setProfileOpen((previous) => !previous)}
        >
          <span>VIEW PROFILE DETAILS</span>

          {profileOpen ? (
            <ChevronDown size={18} />
          ) : (
            <ChevronUp size={18} />
          )}
        </button>

        {profileOpen && (
          <form onSubmit={handleSubmit} className="profile-form">

            <div className="profile-grid">

              {/* Left column */}
              <div className="profile-column">

                <ProfileField
                  label="User Level/Role"
                  name="userRole"
                  value="Assigned role will appear here"
                  readOnly
                  required
                />

                <ProfileField
                  label="Username"
                  name="username"
                  value={formData.username}
                  readOnly
                  required
                />

                <ProfileField
                  label="Last Name"
                  name="lastName"
                  value={formData.lastName}
                  required
                />

                <ProfileField
                  label="Alternate email id"
                  name="alternateEmail"
                  value={formData.alternateEmail}
                />

                <ProfileField
                  label="Alternate Mobile"
                  name="alternateMobile"
                  value={formData.alternateMobile}
                />

              </div>

              {/* Right column */}
              <div className="profile-column">

                <ProfileField
                  label="Designation"
                  name="designation"
                  value={formData.designation}
                  required
                />

                <ProfileField
                  label="First Name"
                  name="firstName"
                  value={formData.firstName}
                  required
                />

                <ProfileField
                  label="Email"
                  name="email"
                  value={formData.email}
                  required
                />

                <ProfileField
                  label="Mobile"
                  name="mobile"
                  value={formData.mobile}
                  required
                />

              </div>

            </div>

            {/* Security Code */}
            <div className="profile-security">

              <button
                type="button"
                className="security-refresh"
                title="Refresh security code"
              >
                <RefreshCw size={13} />
              </button>

              <div className="security-input-row">

                <label htmlFor="securityCode">
                  Security Code
                  <span className="required-star"> *</span>
                </label>

                <input
                  id="securityCode"
                  type="text"
                  name="securityCode"
                  value={formData.securityCode}
                  onChange={handleChange}
                  placeholder="Enter security code"
                  className="profile-input security-input"
                  required
                />

              </div>
            </div>

            {/* Submit */}
            <div className="profile-form-footer">
              <button type="submit" className="profile-submit">
                Submit
              </button>
            </div>

          </form>
        )}

      </section>

      {/* Mobile Number Verification */}
      <section className="profile-panel mobile-panel">

        <button
          type="button"
          className="profile-panel-heading"
          onClick={() => setMobileOpen((previous) => !previous)}
        >
          <span>MOBILE NUMBER</span>

          {mobileOpen ? (
            <ChevronDown size={18} />
          ) : (
            <ChevronUp size={18} />
          )}
        </button>

        {mobileOpen && (
          <div className="mobile-verification">

            <div className="mobile-verification-label">
              Mobile (मोबाइल)
            </div>

            <div className="mobile-verification-value">

              <span className="registered-mobile">
                {formData.mobile || "Not available"}
              </span>

              {mobileVerified ? (
                <span className="verification-verified">
                  Verified
                </span>
              ) : (
                <span className="verification-pending">
                  Pending
                </span>
              )}

            </div>

            <div className="mobile-verification-divider"></div>

          </div>
        )}

      </section>

    </div>
  );
}

export default Profile;
