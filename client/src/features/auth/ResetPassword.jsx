
import { useState, useEffect, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";

import {
    getCaptcha,
    validatePasswordResetToken,
    resetAdminPassword,
} from "../../services/authService";

import "../../styles/login.css";

const ResetPassword = () => {
    const { token } = useParams();

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [captcha, setCaptcha] = useState("");
    const [captchaImage, setCaptchaImage] = useState("");
    const [captchaLoading, setCaptchaLoading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [tokenValid, setTokenValid] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Load CAPTCHA
    const loadCaptcha = useCallback(async () => {
        try {
            setCaptchaLoading(true);
            setCaptcha("");

            const response = await getCaptcha();
            setCaptchaImage(response.data.image || "");
        } catch (err) {
            console.error("CAPTCHA loading failed:", err);
            setError("Unable to load CAPTCHA. Please try again.");
        } finally {
            setCaptchaLoading(false);
        }
    }, []);

    // Validate reset token and load CAPTCHA
    useEffect(() => {
        let active = true;

        const initializePage = async () => {
            try {
                setLoading(true);

                const response =
                    await validatePasswordResetToken(token);

                if (!active) return;

                if (!response.success) {
                    throw new Error(
                        response.message || "Invalid or expired reset link."
                    );
                }

                setTokenValid(true);
                await loadCaptcha();

            } catch (err) {
                if (!active) return;

                setTokenValid(false);
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "This password reset link is invalid or has expired."
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        if (token) {
            initializePage();
        } else {
            setError("Invalid password reset link.");
            setLoading(false);
        }

        return () => {
            active = false;
        };
    }, [token, loadCaptcha]);

    // Submit new password
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (submitting) return;

        setError("");
        setSuccess("");

        if (!password || !confirmPassword || !captcha.trim()) {
            setError("Please fill in all fields.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Password and confirm password do not match.");
            return;
        }

        try {
            setSubmitting(true);

            const response = await resetAdminPassword({
                token,
                password,
                confirmPassword,
                captcha: captcha.trim(),
            });

            if (!response.success) {
                throw new Error(
                    response.message || "Unable to reset password."
                );
            }

            setSuccess(
                response.message || "Your password has been reset successfully."
            );

            setPassword("");
            setConfirmPassword("");
            setCaptcha("");
            setTokenValid(false);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Password reset failed. Please try again."
            );

            await loadCaptcha();

        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">

                <div className="login-header">
                    <h2>Reset Password</h2>
                    <p>Create a new password for your admin account.</p>
                </div>

                {loading && (
                    <p className="login-success">
                        Validating password reset link...
                    </p>
                )}

                {error && (
                    <div className="login-error" role="alert">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="login-success" role="status">
                        {success}
                    </div>
                )}

                {tokenValid && !loading && (
                    <form onSubmit={handleSubmit}>

                        <div className="login-form-group">
                            <label htmlFor="new-password">
                                New Password
                            </label>

                            <input
                                id="new-password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter new password"
                                autoComplete="new-password"
                                disabled={submitting}
                                required
                            />
                        </div>

                        <div className="login-form-group">
                            <label htmlFor="confirm-password">
                                Confirm Password
                            </label>

                            <input
                                id="confirm-password"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm new password"
                                autoComplete="new-password"
                                disabled={submitting}
                                required
                            />
                        </div>

                        <div className="login-form-group">
                            <label htmlFor="reset-captcha">
                                Security Code
                            </label>

                            <div className="captcha-container">
                                <div className="captcha-image-wrapper">
                                    {captchaLoading ? (
                                        <span>Loading CAPTCHA...</span>
                                    ) : captchaImage ? (
                                        <img
                                            src={captchaImage}
                                            alt="Security CAPTCHA"
                                            className="captcha-image"
                                        />
                                    ) : (
                                        <span>CAPTCHA unavailable</span>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    className="captcha-refresh"
                                    onClick={loadCaptcha}
                                    disabled={captchaLoading || submitting}
                                    aria-label="Refresh CAPTCHA"
                                    title="Refresh CAPTCHA"
                                >
                                    <RefreshCw
                                        size={20}
                                        className={
                                            captchaLoading
                                                ? "refresh-spinning"
                                                : ""
                                        }
                                    />
                                </button>
                            </div>

                            <input
                                id="reset-captcha"
                                type="text"
                                value={captcha}
                                onChange={(e) => setCaptcha(e.target.value)}
                                placeholder="Enter security code"
                                autoComplete="off"
                                maxLength={6}
                                disabled={submitting}
                                required
                            />
                        </div>

                        <p style={{
                            fontSize: "12px",
                            color: "#666",
                            lineHeight: "1.5"
                        }}>
                            Password must be 6–20 characters and contain
                            uppercase, lowercase and numeric characters.
                            Allowed special characters: !@#$%^&amp;*?~
                        </p>

                        <button
                            type="submit"
                            className="login-submit"
                            disabled={submitting || captchaLoading}
                        >
                            {submitting ? "Resetting..." : "Reset Password"}
                        </button>

                        <div className="login-back-link">
                            <Link to="/login">
                                ← Back to Login
                            </Link>
                        </div>

                    </form>
                )}

                {success && (
                    <Link to="/login" className="login-back-link">
                        Back to Login
                    </Link>
                )}

                {!loading && !tokenValid && !success && (
                    <Link to="/forgot-password" className="login-back-link">
                        Request a New Reset Link
                    </Link>
                )}

            </div>
        </div>
    );
};

export default ResetPassword;
