import { useEffect, useState } from "react";
import PublicNavigation from "../navigation/PublicNavigation";
import {
  getPublicAssetPath,
  getSafePublicLink,
  getSiteName,
  getSiteTagline,
} from "../../utils/publicSiteUtils";

const fallbackLogo = "/assets/images/logo.png";

function getAdmissionService(services) {
  return services.find((service) =>
    /admission/i.test(`${service.title_en || ""} ${service.title_hi || ""} ${service.link || ""}`)
  );
}

export default function PublicHeader({
  settings,
  services = [],
  language,
  onLanguageChange,
}) {
  const [navigationOpen, setNavigationOpen] = useState(false);
  const logo =
    getPublicAssetPath("uploads/logo", settings?.logo) || fallbackLogo;
  const [logoFailure, setLogoFailure] = useState({ source: "", failed: false });
  const logoSource =
    logoFailure.source === logo && logoFailure.failed ? fallbackLogo : logo;
  const siteName = getSiteName(settings, language);
  const tagline = getSiteTagline(settings, language);
  const email = settings?.email || settings?.email_address || "principal@gov.in";
  const phone = settings?.phone || settings?.contact_number || "0755-xxxxxxx";
  const admissionService = getAdmissionService(services);
  const admissionHref = getSafePublicLink(admissionService?.link)
    || (admissionService?.id ? `/service/${encodeURIComponent(admissionService.id)}` : "/page/admission");

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setNavigationOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  const toggleLanguage = () => {
    const nextLanguage = language === "en" ? "hi" : "en";
    const confirmation = nextLanguage === "hi"
      ? "क्या आप वाकई भाषा को हिंदी भाषा में बदलना चाहते हैं?"
      : "Are you sure you want to change the language to English?";
    if (window.confirm(confirmation)) onLanguageChange(nextLanguage);
  };

  return (
    <header className="public-header">
      <div className="public-top-bar">
        <div className="public-header-container public-top-bar-inner">
          <div className="public-top-links">
            <a href="#main-content">
              {language === "en" ? "Skip to Content" : "सामग्री पर जाएं"}
            </a>
            <a href="/screen-reader">
              {language === "en" ? "Screen Reader" : "स्क्रीन रीडर"}
            </a>
          </div>
          <div className="public-top-links public-top-contact">
            <button type="button" onClick={toggleLanguage}>
              {language === "en" ? "हिन्दी" : "English"}
            </button>
            <a href={`mailto:${email}`}>
              <i className="fa fa-envelope" aria-hidden="true" /> {email}
            </a>
            <a href={`tel:${String(phone).replace(/[^\d+]/g, "")}`}>
              <i className="fa fa-phone" aria-hidden="true" /> {phone}
            </a>
          </div>
        </div>
      </div>

      <div className="public-header-container public-brand-row">
        <a href="/" className="public-brand-link">
          <img
            src={logoSource}
            alt={`${siteName} logo`}
            onError={() => {
              if (logoSource !== fallbackLogo) {
                setLogoFailure({ source: logo, failed: true });
              }
            }}
          />
          <span className="public-brand-copy">
            <strong>{siteName}</strong>
            <small>{tagline}</small>
          </span>
        </a>

        <div className="public-header-actions">
          <a
            className="public-admission-link"
            href={admissionHref}
            target={/^https?:\/\//i.test(admissionHref) ? "_blank" : undefined}
            rel={/^https?:\/\//i.test(admissionHref) ? "noopener noreferrer" : undefined}
          >
            {language === "en" ? "Apply Now" : "अभी आवेदन करें"}
          </a>
          <button
            className="public-navigation-toggle"
            type="button"
            aria-controls="public-primary-navigation"
            aria-expanded={navigationOpen}
            onClick={() => setNavigationOpen((open) => !open)}
          >
            <i
              className={`fa ${navigationOpen ? "fa-times" : "fa-bars"}`}
              aria-hidden="true"
            />
            <span className="public-visually-hidden">
              {navigationOpen
                ? (language === "hi" ? "नेविगेशन बंद करें" : "Close navigation")
                : (language === "hi" ? "नेविगेशन खोलें" : "Open navigation")}
            </span>
          </button>
        </div>
      </div>

      <PublicNavigation
        id="public-primary-navigation"
        location={1}
        language={language}
        isOpen={navigationOpen}
        onNavigate={() => setNavigationOpen(false)}
      />
    </header>
  );
}
