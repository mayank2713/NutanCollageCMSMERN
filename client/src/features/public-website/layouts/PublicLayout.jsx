import { useEffect, useMemo, useState } from "react";
import { Outlet } from "react-router-dom";
import { getPublicSiteData } from "../services/publicMenuService";
import BackToTop from "../components/common/BackToTop";
import PublicFooter from "../components/footer/PublicFooter";
import PublicHeader from "../components/header/PublicHeader";
import PublicSiteProvider from "../context/PublicSiteProvider";
import "../styles/public.css";

const emptySite = {
  settings: null,
  sliders: [],
  services: [],
  news: [],
  testimonials: [],
  collegeStats: [],
  statistics: [],
  notices: [],
  events: [],
  departments: [],
  gallery: [],
  excellence: [],
  importantWebsites: [],
  socialLinks: [],
  messages: [],
  authority: [],
  maintenance: { isUnderMaintenance: false },
};

export default function PublicLayout() {
  const [language, setLanguage] = useState(() => {
    const savedLanguage = window.sessionStorage.getItem("public-language");
    return savedLanguage === "hi" ? "hi" : "en";
  });
  const [site, setSite] = useState(emptySite);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    window.sessionStorage.setItem("public-language", language);
  }, [language]);

  useEffect(() => {
    const favicon = site.settings?.favicon
      ? `/uploads/logo/${String(site.settings.favicon).split(/[\\/]/).pop()}`
      : "";
    if (!favicon) return;
    let link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = favicon;
  }, [site.settings?.favicon]);

  useEffect(() => {
    let active = true;
    getPublicSiteData()
      .then((response) => {
        if (active) setSite({ ...emptySite, ...(response.data || {}) });
      })
      .catch((requestError) => {
        if (active) {
          const savedLanguage =
            window.sessionStorage.getItem("public-language") === "hi" ? "hi" : "en";
          setError(
            requestError.response?.data?.message ||
              (savedLanguage === "hi"
                ? "वेबसाइट सामग्री लोड नहीं हो सकी।"
                : "Unable to load public website content.")
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const context = useMemo(
    () => ({ language, setLanguage, site, loading, error }),
    [language, site, loading, error]
  );

  return (
    <PublicSiteProvider value={context}>
      <div className="public-website">
        {site.maintenance?.isUnderMaintenance ? (
          <main className="public-maintenance-screen" role="status">
            <div className="public-maintenance-card">
              <p className="public-maintenance-eyebrow">
                {language === "hi" ? "पोर्टल रखरखाव" : "PORTAL MAINTENANCE"}
              </p>
              <h1>
                {language === "hi" ? "रखरखाव जारी है" : "UNDER MAINTENANCE"}
              </h1>
              <p>
                {language === "hi"
                  ? "असुविधा के लिए खेद है। हमारी सेवाओं को बेहतर बनाने के लिए पोर्टल अस्थायी रूप से बंद है।"
                  : "Sorry for the inconvenience. To improve our services, the portal is temporarily unavailable."}
              </p>
            </div>
          </main>
        ) : (
          <>
            <PublicHeader
              settings={site.settings}
              services={site.services}
              language={language}
              onLanguageChange={setLanguage}
            />
            {error && (
              <p className="public-error-state public-site-error" role="alert">
                {error}
              </p>
            )}
            <Outlet />
            <PublicFooter
              settings={site.settings}
              services={site.services}
              socialLinks={site.socialLinks}
              language={language}
            />
            <BackToTop />
          </>
        )}
      </div>
    </PublicSiteProvider>
  );
}
