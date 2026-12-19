import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPublicEventById } from "../services/publicMenuService";
import usePublicSite from "../hooks/usePublicSite";
import {
  getLocalizedValue,
  getPublicAssetPath,
} from "../utils/publicSiteUtils";

function formatEventDate(value, language, options) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
    ...options,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default function PublicEventPage() {
  const { id } = useParams();
  const { language } = usePublicSite();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getPublicEventById(id)
      .then((response) => {
        if (active) setEvent(response.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              (language === "hi" ? "कार्यक्रम उपलब्ध नहीं है।" : "Event not found.")
          );
        }
      });
    return () => {
      active = false;
    };
  }, [id, language]);

  const title = getLocalizedValue(event, "title", language);
  const venue = getLocalizedValue(event, "venue", language);
  const description = getLocalizedValue(event, "description", language);
  const attachment = getPublicAssetPath("uploads/events", event?.attachment);
  const start = formatEventDate(event?.event_start_date, language, {
    dateStyle: "long",
    timeStyle: "short",
  });
  const end = formatEventDate(event?.event_end_date, language, {
    dateStyle: "long",
  });

  return (
    <main id="main-content" className="public-main public-service-page">
      <article className="public-content">
        <nav className="public-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">{language === "hi" ? "मुख पृष्ठ" : "Home"}</Link>
          <span aria-hidden="true"> / </span>
          <Link to="/events">{language === "hi" ? "कार्यक्रम" : "Events"}</Link>
          {event && (
            <>
              <span aria-hidden="true"> / </span>
              <span>{title}</span>
            </>
          )}
        </nav>

        {error ? (
          <p role="alert">{error}</p>
        ) : !event ? (
          <p role="status">{language === "hi" ? "कार्यक्रम लोड हो रहा है..." : "Loading event..."}</p>
        ) : (
          <>
            <h1>{title}</h1>
            {(start || end || venue) && (
              <div className="public-event-meta">
                {start && (
                  <p>
                    <strong>{language === "hi" ? "प्रारंभ:" : "Starts:"}</strong> {start}
                  </p>
                )}
                {end && (
                  <p>
                    <strong>{language === "hi" ? "समाप्ति:" : "Ends:"}</strong> {end}
                  </p>
                )}
                {venue && (
                  <p>
                    <strong>{language === "hi" ? "स्थान:" : "Venue:"}</strong> {venue}
                  </p>
                )}
              </div>
            )}
            {attachment && (
              <img
                className="public-module-record-image"
                src={attachment}
                alt={title}
                loading="lazy"
              />
            )}
            {description && (
              <div
                className="public-service-description"
                dangerouslySetInnerHTML={{ __html: description }}
              />
            )}
            {attachment && (
              <p>
                <a href={attachment} target="_blank" rel="noopener noreferrer">
                  {language === "hi" ? "संलग्नक देखें" : "View attachment"}
                </a>
              </p>
            )}
          </>
        )}
      </article>
    </main>
  );
}
