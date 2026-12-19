import { useState } from "react";
import { Link } from "react-router-dom";
import PublicNavigation from "../navigation/PublicNavigation";
import {
  getLocalizedValue,
  getPublicAssetPath,
  getSiteName,
  getSiteTagline,
} from "../../utils/publicSiteUtils";

const fallbackFooterLogo = "/assets/images/logo-footer.png";

function getFooterServiceHref(service) {
  const link = String(service.link || "").trim();
  if (/^https?:\/\//i.test(link)) return link;
  return service.id ? `/service/${encodeURIComponent(service.id)}` : "";
}

export default function PublicFooter({
  settings,
  services = [],
  socialLinks = [],
  language,
}) {
  const siteName = getSiteName(settings, language);
  const tagline = getSiteTagline(settings, language);
  const address = "Bhopal, Madhya Pradesh";
  const email = settings?.email || settings?.email_address || "principal@gov.in";
  const phone = settings?.phone || settings?.contact_number || "0755-xxxxxxx";
  const logo =
    getPublicAssetPath("uploads/logo", settings?.favicon) || fallbackFooterLogo;
  const [logoFailure, setLogoFailure] = useState({ source: "", failed: false });
  const footerLogo =
    logoFailure.source === logo && logoFailure.failed ? fallbackFooterLogo : logo;
  const footerServices = services
    .slice(0, 5)
    .map((service) => ({
      service,
      href: getFooterServiceHref(service),
    }))
    .filter(({ href }) => href);

  return (
    <footer className="public-footer">
      <div className="public-footer-container">
        <section className="public-footer-brand">
          <img
            src={footerLogo}
            alt={`${siteName} footer logo`}
            onError={() => {
              if (
                footerLogo !== fallbackFooterLogo &&
                !(logoFailure.source === logo && logoFailure.failed)
              ) {
                setLogoFailure({ source: logo, failed: true });
              }
            }}
          />
          <h2>{siteName}</h2>
          <p className="public-footer-tagline">{tagline}</p>
          <p>
            {language === "en"
              ? "Empowering women through excellence in education."
              : "शिक्षा में उत्कृष्टता के माध्यम से महिलाओं को सशक्त बनाना।"}
          </p>
          {socialLinks.length > 0 && (
            <div className="public-footer-social-links" aria-label={language === "en" ? "Social links" : "सोशल लिंक"}>
              {socialLinks.map((social) => (
                <a
                  key={social.id ?? social.name}
                  href={social.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={social.name}
                >
                  <i className={social.location} aria-hidden="true" />
                  <span className="visually-hidden">{social.name}</span>
                </a>
              ))}
            </div>
          )}
        </section>

        <section className="public-footer-column">
          <h2>{language === "en" ? "Quick Links" : "त्वरित सम्पर्क"}</h2>
          <PublicNavigation location={2} language={language} />
        </section>

        {footerServices.length > 0 && (
          <section className="public-footer-column">
            <h2>{language === "en" ? "Useful Links" : "उपयोगी सम्पर्क"}</h2>
            <ul className="public-footer-service-list">
              {footerServices.map(({ service, href }) => (
                <li key={service.id ?? service.title_en ?? service.link}>
                  <a
                    href={href}
                  >
                    {getLocalizedValue(service, "title", language) ||
                      service.title_en ||
                      service.title_hi}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="public-footer-column public-footer-contact">
          <h2>{language === "en" ? "Contact" : "संपर्क"}</h2>
          <p>
            <i className="fa fa-map-marker" aria-hidden="true" />
            {/<[a-z][\s\S]*>/i.test(address)
              ? <span dangerouslySetInnerHTML={{ __html: address }} />
              : <span>{address}</span>}
          </p>
          <p>
            <i className="fa fa-envelope" aria-hidden="true" />
            <a href={`mailto:${email}`}>{email}</a>
          </p>
          <p>
            <i className="fa fa-phone" aria-hidden="true" />
            <a href={`tel:${String(phone).replace(/[^\d+]/g, "")}`}>{phone}</a>
          </p>
        </section>

      </div>

      <div className="public-footer-bottom">
        <div className="public-footer-container">
          <span>© {new Date().getFullYear()} {siteName} {tagline}</span>
          <Link to="/feedback">
            {language === "en" ? "Feedback" : "फ़ीडबैक"}
          </Link>
          <a href="https://mpsedc.mp.gov.in/">
            {language === "en"
              ? "Designed & Developed by Center of Excellence (CoE), MPSeDC"
              : "सेंटर ऑफ़ एक्सीलेंस (CoE), MPSeDC द्वारा डिज़ाइन और विकसित"}
          </a>
        </div>
      </div>
    </footer>
  );
}
