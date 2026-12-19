import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPublicServiceById } from "../services/publicMenuService";
import usePublicSite from "../hooks/usePublicSite";
import { getLocalizedValue, getSafePublicLink } from "../utils/publicSiteUtils";

function getServiceAccessHref(value) {
  const link = String(value || "").trim();
  if (!link || link === "#") return "";
  if (/^(https?:)?\/\//i.test(link)) return link;
  return getSafePublicLink(link);
}

export default function PublicServicePage() {
  const { id } = useParams();
  const { language } = usePublicSite();
  const [service, setService] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getPublicServiceById(id)
      .then((response) => {
        if (active) setService(response.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              (language === "hi" ? "सेवा उपलब्ध नहीं है।" : "Service not found.")
          );
        }
      });
    return () => {
      active = false;
    };
  }, [id, language]);

  const title = getLocalizedValue(service, "title", language);
  const description = getLocalizedValue(service, "description", language);
  const accessHref = getServiceAccessHref(service?.link);

  return (
    <main id="main-content" className="public-main public-service-page public-about-page public-about-page--service">
      <article className="public-content">
        <nav className="public-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">{language === "hi" ? "मुख पृष्ठ" : "Home"}</Link>
          <span aria-hidden="true"> / </span>
          <span>{language === "en" ? "Services" : "सेवाएं"}</span>
          {service && (
            <>
              <span aria-hidden="true"> / </span>
              <span>{title}</span>
            </>
          )}
        </nav>

        {error ? (
          <p role="alert">{error}</p>
        ) : !service ? (
          <p role="status">{language === "en" ? "Loading service..." : "सेवा लोड हो रही है..."}</p>
        ) : (
          <>
            <h1>{title}</h1>
            <div
              className="public-service-description"
              dangerouslySetInnerHTML={{ __html: description || "" }}
            />
            {accessHref && (
              <a
                className="public-service-access"
                href={accessHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                {language === "en" ? "Access Service" : "सेवा का उपयोग करें"}
                <i className="fa fa-external-link" aria-hidden="true" />
              </a>
            )}
          </>
        )}
      </article>
    </main>
  );
}
