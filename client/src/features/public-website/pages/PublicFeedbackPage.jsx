import { useCallback, useEffect, useState } from "react";
import { getCaptcha } from "../../../services/authService";
import { submitFeedback } from "../services/publicMenuService";
import usePublicSite from "../hooks/usePublicSite";

const emptyForm = {
  name: "",
  email: "",
  mobile: "",
  subject: "",
  message: "",
  captcha: "",
};

export default function PublicFeedbackPage() {
  const { language } = usePublicSite();
  const [form, setForm] = useState(emptyForm);
  const [captchaImage, setCaptchaImage] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const refreshCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    setError("");
    try {
      const response = await getCaptcha();
      setCaptchaImage(response.data.image);
      setForm((current) => ({ ...current, captcha: "" }));
    } catch {
      setCaptchaImage("");
      setError(language === "hi"
        ? "सुरक्षा कोड उपलब्ध नहीं है। कृपया पुनः प्रयास करें।"
        : "Unable to load the security code. Please try again.");
    } finally {
      setCaptchaLoading(false);
    }
  }, [language]);

  useEffect(() => {
    // Loading the CAPTCHA is the purpose of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshCaptcha();
  }, [refreshCaptcha]);

  const setField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await submitFeedback({
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
        captcha: form.captcha.trim(),
      });
      setSuccess(language === "hi"
        ? "आपका फ़ीडबैक सफलतापूर्वक जमा हुआ।"
        : "Your feedback was submitted successfully.");
      setForm(emptyForm);
      await refreshCaptcha();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          (language === "hi"
            ? "फ़ीडबैक जमा नहीं हो सका।"
            : "Unable to submit feedback.")
      );
      await refreshCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main id="main-content" className="public-main public-feedback-page public-about-page public-about-page--feedback">
      <section className="public-content">
        <h1>{language === "hi" ? "फ़ीडबैक" : "Feedback"}</h1>
        <p>
          {language === "hi"
            ? "अपना नाम, संपर्क विवरण और संदेश दर्ज करें।"
            : "Enter your name, contact details, and message."}
        </p>
        {error && <p role="alert" className="public-feedback-error">{error}</p>}
        {success && <p role="status" className="public-feedback-success">{success}</p>}
        <form className="public-feedback-form" onSubmit={handleSubmit}>
          <label htmlFor="feedback-name">
            {language === "hi" ? "नाम" : "Name"} <span>*</span>
          </label>
          <input
            id="feedback-name"
            value={form.name}
            onChange={(event) => setField("name", event.target.value)}
            maxLength={100}
            required
          />

          <label htmlFor="feedback-email">
            {language === "hi" ? "ईमेल" : "Email"} <span>*</span>
          </label>
          <input
            id="feedback-email"
            type="email"
            value={form.email}
            onChange={(event) => setField("email", event.target.value)}
            maxLength={100}
            required
          />

          <label htmlFor="feedback-mobile">
            {language === "hi" ? "मोबाइल" : "Mobile"} <span>*</span>
          </label>
          <input
            id="feedback-mobile"
            inputMode="numeric"
            value={form.mobile}
            onChange={(event) => setField("mobile", event.target.value.replace(/\D/g, ""))}
            minLength={10}
            maxLength={10}
            required
          />

          <label htmlFor="feedback-subject">
            {language === "hi" ? "विषय" : "Subject"} <span>*</span>
          </label>
          <input
            id="feedback-subject"
            value={form.subject}
            onChange={(event) => setField("subject", event.target.value)}
            maxLength={255}
            required
          />

          <label htmlFor="feedback-message">
            {language === "hi" ? "संदेश" : "Message"} <span>*</span>
          </label>
          <textarea
            id="feedback-message"
            value={form.message}
            onChange={(event) => setField("message", event.target.value)}
            maxLength={500}
            rows={5}
            required
          />

          <label htmlFor="feedback-captcha">
            {language === "hi" ? "सुरक्षा कोड" : "Security Code"} <span>*</span>
          </label>
          <div className="public-feedback-captcha">
            {captchaImage ? (
              <img
                src={captchaImage}
                alt={language === "hi" ? "सुरक्षा CAPTCHA" : "Security CAPTCHA"}
              />
            ) : (
              <span>
                {captchaLoading
                  ? (language === "hi" ? "लोड हो रहा है..." : "Loading...")
                  : (language === "hi" ? "उपलब्ध नहीं" : "Unavailable")}
              </span>
            )}
            <button type="button" onClick={refreshCaptcha} disabled={captchaLoading}>
              {language === "hi" ? "नया कोड" : "Refresh"}
            </button>
          </div>
          <input
            id="feedback-captcha"
            value={form.captcha}
            onChange={(event) => setField("captcha", event.target.value)}
            required
          />

          <button type="submit" disabled={submitting || captchaLoading || !captchaImage}>
            {submitting
              ? (language === "hi" ? "जमा हो रहा है..." : "Submitting...")
              : (language === "hi" ? "फ़ीडबैक जमा करें" : "Submit Feedback")}
          </button>
        </form>
      </section>
    </main>
  );
}
