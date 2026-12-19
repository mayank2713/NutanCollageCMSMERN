
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, ArrowLeft, KeyRound } from "lucide-react";

import {
    getCaptcha,
    requestPasswordReset,
    lookupUsernameRecovery,
    deliverUsernameRecovery,
} from "../../services/authService";

import "../../styles/login.css";

const ForgotPassword = () => {
    const [deliveryMethod, setDeliveryMethod] = useState("email");
    const [identifier, setIdentifier] = useState("");
    const [captcha, setCaptcha] = useState("");
    const [captchaImage, setCaptchaImage] = useState("");
    const [captchaLoading, setCaptchaLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [resetUrl, setResetUrl] = useState("");
    const [recoveryData, setRecoveryData] = useState(null);
    const [selectedChannel, setSelectedChannel] = useState("");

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

        if (deliveryMethod === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim())) {
            setError("Please enter a valid registered email address.");
            return;
        }

        if (deliveryMethod === "mobile" && !/^[6-9]\d{9}$/.test(identifier.trim().replace(/\D/g, "").slice(-10))) {
            setError("Please enter a valid 10-digit registered mobile number.");
            return;
        }

        try {
            setSubmitting(true);

            if (deliveryMethod === "username") {
                const response = await lookupUsernameRecovery(
                    identifier.trim(),
                    captcha.trim()
                );

                if (!response.success) {
                    throw new Error(response.message || "Unable to process your request.");
                }

                if (response.data?.recoveryRef && response.data?.options) {
                    setRecoveryData(response.data);
                    const defaultChannel = response.data.options.email ? "email" : "mobile";
                    setSelectedChannel(defaultChannel);
                } else {
                    setSuccess(
                        response.message ||
                        "If an account matches the provided information, a password reset link will be sent."
                    );
                }
                setCaptcha("");
                return;
            }

            const response = await requestPasswordReset(
                identifier.trim(),
                captcha.trim(),
                deliveryMethod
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

    const handleDeliverUsernameRecovery = async (e) => {
        e.preventDefault();
        if (submitting || !recoveryData?.recoveryRef || !selectedChannel) return;

        setError("");
        setSubmitting(true);
        try {
            const response = await deliverUsernameRecovery(
                recoveryData.recoveryRef,
                selectedChannel
            );
            setRecoveryData(null);
            setIdentifier("");
            setSuccess(
                response.message ||
                "If an account matches the provided information, a password reset link will be sent."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to process your request. Please try again."
            );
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

                {/* Username Masked Delivery Selection */}
                {!success && recoveryData && (
                    <form onSubmit={handleDeliverUsernameRecovery}>
                        <div className="login-form-group">
                            <label>Where would you like to receive your password reset link?</label>
                            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "8px" }}>
                                {recoveryData.options.email && (
                                    <label
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "12px",
                                            padding: "12px 14px",
                                            borderRadius: "8px",
                                            border: selectedChannel === "email" ? "2px solid #9a3412" : "1px solid #cbd5e1",
                                            background: selectedChannel === "email" ? "#fff7ed" : "#f8fafc",
                                            cursor: "pointer",
                                            margin: 0,
                                        }}
                                    >
                                        <input
                                            type="radio"
                                            name="recoveryChannel"
                                            value="email"
                                            checked={selectedChannel === "email"}
                                            onChange={() => setSelectedChannel("email")}
                                            style={{ width: "18px", height: "18px", margin: 0, accentColor: "#9a3412", flexShrink: 0 }}
                                        />
                                        <span style={{ fontSize: "14px", color: "#1e293b" }}>
                                            Email: <strong>{recoveryData.options.email}</strong>
                                        </span>
                                    </label>
                                )}
                                {recoveryData.options.mobile && (
                                    <label
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "12px",
                                            padding: "12px 14px",
                                            borderRadius: "8px",
                                            border: selectedChannel === "mobile" ? "2px solid #9a3412" : "1px solid #cbd5e1",
                                            background: selectedChannel === "mobile" ? "#fff7ed" : "#f8fafc",
                                            cursor: "pointer",
                                            margin: 0,
                                        }}
                                    >
                                        <input
                                            type="radio"
                                            name="recoveryChannel"
                                            value="mobile"
                                            checked={selectedChannel === "mobile"}
                                            onChange={() => setSelectedChannel("mobile")}
                                            style={{ width: "18px", height: "18px", margin: 0, accentColor: "#9a3412", flexShrink: 0 }}
                                        />
                                        <span style={{ fontSize: "14px", color: "#1e293b" }}>
                                            Mobile: <strong>{recoveryData.options.mobile}</strong>
                                        </span>
                                    </label>
                                )}
                            </div>
                        </div>
                        <button
                            type="submit"
                            className="login-submit"
                            disabled={submitting}
                        >
                            {submitting ? "Sending..." : "Send Reset Link"}
                        </button>
                    </form>
                )}

                {/* Forgot Password Form */}
                {!success && !recoveryData && (
                    <form onSubmit={handleSubmit}>
                        <div className="login-form-group">
                            <label>Delivery Method</label>
                            <div style={{ display: "flex", gap: "10px", marginTop: "4px" }}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDeliveryMethod("email");
                                        setIdentifier("");
                                        setError("");
                                    }}
                                    style={{
                                        flex: 1,
                                        padding: "8px 12px",
                                        borderRadius: "6px",
                                        border: deliveryMethod === "email" ? "2px solid #9a3412" : "1px solid #cbd5e1",
                                        background: deliveryMethod === "email" ? "#fff7ed" : "#ffffff",
                                        color: deliveryMethod === "email" ? "#9a3412" : "#334155",
                                        fontWeight: 600,
                                        cursor: "pointer",
                                    }}
                                >
                                    Email Address
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDeliveryMethod("mobile");
                                        setIdentifier("");
                                        setError("");
                                    }}
                                    style={{
                                        flex: 1,
                                        padding: "8px 12px",
                                        borderRadius: "6px",
                                        border: deliveryMethod === "mobile" ? "2px solid #9a3412" : "1px solid #cbd5e1",
                                        background: deliveryMethod === "mobile" ? "#fff7ed" : "#ffffff",
                                        color: deliveryMethod === "mobile" ? "#9a3412" : "#334155",
                                        fontWeight: 600,
                                        cursor: "pointer",
                                    }}
                                >
                                    Mobile Number
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDeliveryMethod("username");
                                        setIdentifier("");
                                        setError("");
                                    }}
                                    style={{
                                        flex: 1,
                                        padding: "8px 12px",
                                        borderRadius: "6px",
                                        border: deliveryMethod === "username" ? "2px solid #9a3412" : "1px solid #cbd5e1",
                                        background: deliveryMethod === "username" ? "#fff7ed" : "#ffffff",
                                        color: deliveryMethod === "username" ? "#9a3412" : "#334155",
                                        fontWeight: 600,
                                        cursor: "pointer",
                                    }}
                                >
                                    Username
                                </button>
                            </div>
                        </div>

                        <div className="login-form-group">
                            <label htmlFor="identifier">
                                {deliveryMethod === "mobile"
                                    ? "Registered Mobile Number"
                                    : deliveryMethod === "username"
                                        ? "Registered Username"
                                        : "Registered Email Address"}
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
