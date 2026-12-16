
import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { getCaptcha } from "../../services/authService";
import { RefreshCw } from "lucide-react";
import "../../styles/login.css";
import { Link } from "react-router-dom";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [captchaImage, setCaptchaImage] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const refreshCaptcha = useCallback(async () => {
    try {
      setCaptchaLoading(true);
      setCaptcha("");
      setError("");

      const response = await getCaptcha();
      setCaptchaImage(response.data.image);
    } catch (err) {
      setCaptchaImage("");
      setError("Unable to load security code. Please refresh.");
      console.error("CAPTCHA loading failed:", err);
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCaptcha();
  }, [refreshCaptcha]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!username.trim()) {
      setError("Username is required field.");
      return;
    }

    if (!password) {
      setError("Password is required field.");
      return;
    }

    if (!captcha.trim()) {
      setError("Security code is required field.");
      return;
    }

    try {
      setSubmitting(true);

      await login(username.trim(), password, captcha.trim());

      const redirectTo =
        location.state?.from?.pathname || "/admin/dashboard";

      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Invalid username or password."
      );

      // Every login attempt consumes the previous CAPTCHA.
      await refreshCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-wrapper">
        <div className="login-card">
          <form
            className="login-form"
            onSubmit={handleSubmit}
            autoComplete="off"
          >
            <div className="form-group">
              <label htmlFor="login-username">Username</label>

              <input
                id="login-username"
                className="form-control"
                type="text"
                name="username"
                placeholder="Username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                autoFocus
                disabled={submitting}
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>

              <input
                id="login-password"
                className="form-control"
                type="password"
                name="password"
                placeholder="Password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                disabled={submitting}
              />
            </div>

            <div className="form-group captcha-group">
              <label htmlFor="login-captcha">Security Code</label>

              <div className="captcha-display">
                {captchaImage ? (
                 
                  <img
                    src={captchaImage}
                    alt="CAPTCHA"
                    className="captcha-image"
                   />
                ) : (
                  <div className="captcha-image captcha-placeholder">
                    {captchaLoading ? "Loading..." : "Unavailable"}
                  </div>
                )}

                <button
                  type="button"
                  className="captcha-refresh"
                  onClick={refreshCaptcha}
                  disabled={captchaLoading || submitting}
                  aria-label="Refresh security code"
                  title="Refresh security code"
                >
                  <RefreshCw size={18} />
                </button>
              </div>

              <input
                id="login-captcha"
                className="form-control"
                type="text"
                name="captcha"
                placeholder="Enter security code"
                value={captcha}
                onChange={(event) =>
                  setCaptcha(event.target.value.toUpperCase())
                }
                autoComplete="off"
                maxLength={6}
                disabled={submitting}
              />
            </div>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <div className="form-actions">
              <button
                id="btnLoginUser"
                type="submit"
                className="btn-login"
                disabled={submitting || captchaLoading || !captchaImage}
              >
                {submitting ? "Please wait..." : "Login"}
              </button>
            </div>
          </form>
          <div style={{ textAlign: "center", marginTop: "15px" }}>
    <Link
        to="/forgot-password"
        style={{ color: "#e68900", textDecoration: "none", fontSize: "14px" }}
    >
        Forgot Password?
    </Link>
</div>
        </div>
      </div>
    </div>
  );
}

export default Login;
