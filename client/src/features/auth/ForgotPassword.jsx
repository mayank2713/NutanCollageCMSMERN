
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, ArrowLeft, KeyRound } from "lucide-react";

import {
    getCaptcha,
    requestPasswordReset,
} from "../../services/authService";

import "../../styles/login.css";

const ForgotPassword = () => {
    const [identifier, setIdentifier] = useState("");
    const [captcha, setCaptcha] = useState("");
    const [captchaImage, setCaptchaImage] = useState("");
    const [captchaLoading, setCaptchaLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [resetUrl, setResetUrl] = useState("");

    // Load CAPTCHA
    const loadCaptcha = useCallback(async () => {
        try {
            setCaptchaLoading(true);
            setCaptcha("");
            setError("");

            const response = await getCaptcha();
            setCaptchaImage(response.data.image || "");
        } catch (err) {
            console.error("CAPTCHA loading failed:", err);
            setCaptchaImage("");
            setError("Unable to load CAPTCHA. Please try again.");
        } finally {
            setCaptchaLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCaptcha();
    }, [loadCaptcha]);

    // Submit forgot password request
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (submitting) return;

        setError("");
        setSuccess("");
        setResetUrl("");

        if (!identifier.trim() || !captcha.trim()) {
            setError("Please fill in all fields.");
            return;
        }

        try {
            setSubmitting(true);

            const response = await requestPasswordReset(
                identifier.trim(),
                captcha.trim()
            );

            if (!response.success) {
                throw new Error(
                    response.message || "Unable to process your request."
                );
            }

            if (response.data?.resetUrl) {
                setResetUrl(response.data.resetUrl);
                setSuccess(
                    "Your password reset link has been generated successfully. Click the button below to reset your password."
                );
            } else {
                setSuccess(
                    response.message ||
                    "If an active account matches your details, password reset instructions will be sent."
                );
            }

            setIdentifier("");
            setCaptcha("");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to process your request. Please try again."
            );

            await loadCaptcha();

        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">

                {/* Header */}
                <div className="login-header">
                    <h2>Forgot Password?</h2>
                    <p>
                        Enter your registered email, mobile number
                        or username to reset your password.
                    </p>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="login-error" role="alert">
                        {error}
                    </div>
                )}

                {/* Success Message */}
                {success && (
                    <div className="login-success" role="status">
                        {success}
                    </div>
                )}

                {/* Development Reset Link */}
                {resetUrl && (
                    <div className="login-reset-link">

                        <div className="reset-link-heading">
                            <KeyRound size={20} />
                            <span>Development Reset Link</span>
                        </div>

                        <p>
                            Your reset link is ready. Click below to
                            create your new password.
                        </p>

                        <a
                            href={resetUrl}
                            className="login-reset-button"
                        >
                            Open Reset Password Page
                        </a>

                    </div>
                )}

                {/* Forgot Password Form */}
                {!success && (
                    <form onSubmit={handleSubmit}>

                        <div className="login-form-group">
                            <label htmlFor="identifier">
                                Email / Mobile Number / Username
                            </label>

                            <input
                                id="identifier"
                                type="text"
                                value={identifier}
                                onChange={(e) =>
                                    setIdentifier(e.target.value)
                                }
                                placeholder="Enter your registered details"
                                autoComplete="username"
                                maxLength={100}
                                disabled={submitting}
                                required
                            />
                        </div>

                        {/* CAPTCHA */}
                        <div className="login-form-group captcha-group">
                            <label htmlFor="captcha">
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
                                        <span>
                                            CAPTCHA unavailable
                                        </span>
                                    )}

                                </div>

                                <button
                                    type="button"
                                    className="captcha-refresh"
                                    onClick={loadCaptcha}
                                    disabled={
                                        captchaLoading || submitting
                                    }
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
                                id="captcha"
                                type="text"
                                value={captcha}
                                onChange={(e) =>
                                    setCaptcha(e.target.value)
                                }
                                placeholder="Enter security code"
                                autoComplete="off"
                                maxLength={6}
                                disabled={submitting}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="login-submit"
                            disabled={submitting || captchaLoading}
                        >
                            {submitting ? "Processing..." : "Submit"}
                        </button>

                    </form>
                )}

                {/* Back to Login */}
                <div className="login-back-link">
                    <Link to="/login">
                        <ArrowLeft size={15} />
                        <span>Back to Login</span>
                    </Link>
                </div>

            </div>
        </div>
    );
};

export default ForgotPassword;
