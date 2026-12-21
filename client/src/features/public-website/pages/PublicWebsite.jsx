import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchPublicDefaultPage } from "../../../services/pageService";
import PublicNavigation from "../components/navigation/PublicNavigation";
import usePublicSite from "../hooks/usePublicSite";
import { applyPublicPageMetadata } from "../utils/publicPageMetadata";
import {
  getLocalizedValue as localized,
  getPublicAssetPath as uploadPath,
} from "../utils/publicSiteUtils";

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-IN");
};

const formatCampusDateParts = (value, language) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { day: "", month: "" };
  return {
    day: date.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", {
      day: "2-digit",
      timeZone: "Asia/Kolkata",
    }),
    month: date.toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", {
      month: "short",
      timeZone: "Asia/Kolkata",
    }).replace(".", "").toUpperCase(),
  };
};

const formatCampusTime = (value, language) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString(language === "hi" ? "hi-IN" : "en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      });
};

const plainText = (value) =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();

const getStudentCornerHref = (value) => {
  const url = String(value || "").trim();
  if (!url || url === "#" || /^(javascript:|data:)/i.test(url)) return "";
  if (/^(https?:)?\/\//i.test(url) || url.startsWith("/")) return url;
  if (/^academic$/i.test(url)) return "/module/academic";
  return `/page/${encodeURIComponent(url)}`;
};

const getPartnerHref = (value) => {
  const url = String(value || "").trim();
  if (!url || url === "#") return "";
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("//")) return `https:${url}`;
  if (/^[a-z][a-z\d+.-]*:/i.test(url)) return "";
  return `https://${url}`;
};

function getQuickAccessHref(service) {
  const title = `${service?.title_en || ""} ${service?.title_hi || ""}`.toLowerCase();
  const sourceLink = String(service?.link || "").trim();

  if (/^https?:\/\//i.test(sourceLink)) return sourceLink;
  if (/admission/i.test(title) || /^admission$/i.test(sourceLink)) return "/page/admission";
  if (/academic/i.test(title) || /^academic$/i.test(sourceLink)) return "/academic";
  if (/examination/i.test(title) || /^examination$/i.test(sourceLink)) return "/module/examination-services";
  if (/scholarship/i.test(title) || /^scholarship$/i.test(sourceLink)) return "/service/12";
  if (/downloads/i.test(title) || /^downloads$/i.test(sourceLink)) return "/downloads";
  if (/library/i.test(title) || /^library$/i.test(sourceLink)) return "/service/15";
  if (sourceLink === "#") return "";
  if (sourceLink && sourceLink !== "#") return getStudentCornerHref(sourceLink);
  return "";
}

export default function PublicWebsite() {
  const { language, site, loading } = usePublicSite();
  const [defaultPage, setDefaultPage] = useState(null);
  const [defaultPageError, setDefaultPageError] = useState("");
  const [sideMenuState, setSideMenuState] = useState({
    hasMenus: false,
    error: "",
  });

  useEffect(() => {
    let active = true;
    fetchPublicDefaultPage()
      .then((response) => {
        const page = response.data?.data;
        if (!page || typeof page !== "object" || Array.isArray(page)) {
          throw new Error("The default page response is invalid.");
        }
        if (active) setDefaultPage(page);
      })
      .catch((error) => {
        if (!active || error.response?.status === 404) return;
        setDefaultPageError(
          error.response?.data?.message ||
            error.message ||
            "Unable to load the default page."
        );
      });

    return () => {
      active = false;
    };
  }, []);

  const isPublishedDefaultPage =
    Number(defaultPage?.is_default) === 1 &&
    Number(defaultPage?.page_status) === 1 &&
    Number(defaultPage?.is_delete) === 0;
  const defaultPageTitle =
    language === "hi"
      ? String(defaultPage?.page_title_hi || "")
      : String(defaultPage?.page_title_en || "");
  const defaultPageDescription =
    language === "hi"
      ? String(defaultPage?.page_description_hi || "")
      : String(defaultPage?.page_description_en || "");

  useEffect(() => {
    if (!isPublishedDefaultPage) return undefined;
    return applyPublicPageMetadata(defaultPage, defaultPageTitle);
  }, [defaultPage, defaultPageTitle, isPublishedDefaultPage]);

  const newsItems = Array.isArray(site.news) ? site.news : [];
  const testimonials = Array.isArray(site.testimonials) ? site.testimonials : [];
  const importantWebsites = Array.isArray(site.importantWebsites)
    ? site.importantWebsites
    : [];

  const slider = site.sliders?.[0] || null;
  const admissionNotice = site.notices.find((notice) =>
    /admission/i.test(notice.title_en || notice.title_hi || "")
  );
  const admissionService = site.services.find((service) =>
    /admission/i.test(`${service.title_en || ""} ${service.link || ""}`)
  );
  const heroImage = uploadPath(
    "uploads/slider",
    language === "hi"
      ? slider?.attachment_hindi || slider?.attachment
      : slider?.attachment_english || slider?.attachment
  );
  const principal = site.messages.find((message) =>
    /principal/i.test(message.designation_en || "")
  ) || site.messages[0] || null;

  return (
    <main id="main-content" className="public-homepage">
        {loading && (
          <p className="public-load-state" role="status">
            {language === "en" ? "Loading website content…" : "वेबसाइट सामग्री लोड हो रही है…"}
          </p>
        )}

        {!loading && slider && (
          <section className="public-hero">
            <div className="public-hero-copy">
              <span className="public-hero-badge">
                {language === "en"
                  ? "NAAC Accredited | Autonomous"
                  : "NAAC मान्यता प्राप्त | स्वायत्त"}
              </span>
              <h1>{localized(slider, "title", language)}</h1>
              <p>{localized(slider, "desc", language)}</p>
              <div className="public-hero-actions">
                {admissionService?.link && admissionService.link !== "#" && (
                  <a href={admissionService.link}>
                    {language === "en" ? "Apply Online" : "ऑनलाइन आवेदन करें"}
                  </a>
                )}
                <a className="secondary" href="/explore-departments">
                  {language === "en" ? "Explore Departments" : "विभाग देखें"}
                </a>
              </div>
            </div>
            {heroImage && (
              <div className="public-hero-visual">
                <div className="public-hero-image">
                  <img
                    src={heroImage}
                    alt={localized(slider, "title", language)}
                  />
                </div>
                <div className="public-hero-float public-hero-float-admission">
                  <i className="bi bi-mortarboard-fill" aria-hidden="true" />
                  <span>
                    <strong>{language === "en" ? "Admission Open" : "प्रवेश खुला"}</strong>
                    <small>{language === "en" ? "2026-27 Session" : "2026-27 सत्र"}</small>
                  </span>
                </div>
                <div className="public-hero-float public-hero-float-naac">
                  <i className="bi bi-award-fill" aria-hidden="true" />
                  <span>
                    <strong>{language === "en" ? "NAAC Accredited" : "NAAC मान्यता प्राप्त"}</strong>
                    <small>{language === "en" ? "Autonomous College" : "स्वायत्त कॉलेज"}</small>
                  </span>
                </div>
                <div className="public-hero-fixed-links" aria-label={language === "en" ? "Quick links" : "त्वरित लिंक"}>
                  <a href="/page/admission"><i className="bi bi-mortarboard" aria-hidden="true" />{language === "en" ? "Admission" : "प्रवेश"}</a>
                  <a href="/page/prospectus"><i className="bi bi-journal-text" aria-hidden="true" />{language === "en" ? "Prospectus" : "परिपत्र"}</a>
                  <a href="/page/contact-us"><i className="bi bi-envelope" aria-hidden="true" />{language === "en" ? "Contact" : "संपर्क"}</a>
                </div>
              </div>
            )}
          </section>
        )}

        {!loading && admissionNotice && (
          <section className="public-admission-banner">
            <div>
              <h2>
                {language === "en"
                  ? "Admission Open 2026-27"
                  : "2026-27 सत्र में प्रवेश खुला है"}
              </h2>
              <p>
                {language === "en"
                  ? "Apply online for UG & PG programmes."
                  : "यूजी और पीजी कार्यक्रमों के लिए ऑनलाइन आवेदन करें।"}
              </p>
            </div>
            {admissionService?.link && admissionService.link !== "#" && (
              <a href={admissionService.link}>
                {language === "en" ? "Apply Now" : "अभी आवेदन करें"}
              </a>
            )}
          </section>
        )}

        {site.services.length > 0 && (
          <section className="public-services">
            <div className="public-section-heading">
              <span>{language === "en" ? "Student Services" : "छात्र सेवाएँ"}</span>
              <h2>{language === "en" ? "Quick Access" : "त्वरित पहुँच"}</h2>
              <p>
                {language === "en"
                  ? "Access all student portals and essential academic services."
                  : "सभी छात्र पोर्टल और आवश्यक शैक्षणिक सेवाओं का उपयोग करें।"}
              </p>
            </div>
            <div className="public-service-grid">
              {site.services.slice(0, 6).map((service) => {
                const title = localized(service, "title", language);
                const destination = getQuickAccessHref(service);
                const externalLink = /^https?:\/\//i.test(destination);
                const card = (
                  <>
                    <i className={service.icon_class || "bi bi-grid-fill"} />
                    <strong>{title}</strong>
                  </>
                );
                if (!destination) {
                  return (
                    <div
                      key={service.id}
                      className="public-service-card"
                      aria-disabled="true"
                      title={language === "en" ? "Destination unavailable" : "गंतव्य उपलब्ध नहीं"}
                    >
                      {card}
                    </div>
                  );
                }
                return externalLink ? (
                  <a
                    key={service.id}
                    href={destination}
                    className="public-service-card"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {card}
                  </a>
                ) : (
                  <Link
                    key={service.id}
                    to={destination}
                    className="public-service-card"
                  >
                    {card}
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {principal && (
          <div className="public-principal-layout">
            <section className="public-principal">
              <div className="public-principal-photo">
                {principal.attachment && (
                  <img
                    src={uploadPath("uploads/files", principal.attachment)}
                    alt={localized(principal, "title", language)}
                  />
                )}
                <div className="public-principal-photo-stat">
                  <strong>{principal.experience || "35+"}</strong>
                  <span>{localized(principal, "experience_text", language) || (language === "en" ? "Years of Excellence" : "उत्कृष्टता के वर्ष")}</span>
                </div>
              </div>
              <div className="public-principal-copy">
                <span>{language === "en" ? "Principal's Message" : "प्राचार्य संदेश"}</span>
                <h2>
                  {localized(principal, "heading", language) ||
                    localized(principal, "title", language)}
                </h2>
                <p>{localized(principal, "message", language)}</p>
                <div className="public-principal-signature">
                  {principal.signature && (
                    <img
                      src={uploadPath("uploads/files", principal.signature)}
                      alt=""
                    />
                  )}
                  <div>
                    <strong>{localized(principal, "title", language)}</strong>
                    <span>{localized(principal, "designation", language)}</span>
                  </div>
                </div>
                <Link
                  className="public-principal-read"
                  to={
                    principal.id
                      ? `/message-board/details/${encodeURIComponent(principal.id)}`
                      : "/message-board"
                  }
                >
                  {language === "en" ? "Read Full Message" : "पूरा संदेश पढ़ें"}
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>
            </section>

            {site.excellence.length > 0 && (
              <aside className="public-student-corner">
                <div className="public-student-corner-heading">
                  <i className="bi bi-mortarboard-fill" aria-hidden="true" />
                  <div>
                    <h2>{language === "en" ? "Student Corner" : "छात्र कॉर्नर"}</h2>
                    <p>{language === "en" ? "Quick Access" : "त्वरित पहुँच"}</p>
                  </div>
                </div>
                <div className="public-student-corner-grid">
                  {site.excellence.slice(0, 4).map((item) => {
                    const href = getStudentCornerHref(item.url);
                    const content = (
                      <>
                        <i className={item.icon_class || "bi bi-grid-fill"} aria-hidden="true" />
                        <strong>{localized(item, "title", language)}</strong>
                        <i className="bi bi-arrow-right public-student-corner-arrow" aria-hidden="true" />
                      </>
                    );
                    return href ? (
                      <a className="public-student-corner-card" href={href} key={item.id}>
                        {content}
                      </a>
                    ) : (
                      <div className="public-student-corner-card" key={item.id}>
                        {content}
                      </div>
                    );
                  })}
                </div>
                <a className="public-student-corner-view" href="/examinationservices">
                  {language === "en" ? "View All Services" : "सभी सेवाएँ देखें"}
                </a>
              </aside>
            )}
          </div>
        )}

        {site.collegeStats.length > 0 && (
          <section className="public-stats">
            {site.collegeStats.map((stat) => (
              <div key={stat.id}>
                <i className={stat.icon_class || "bi bi-buildings"} aria-hidden="true" />
                <strong>{stat.count_value}</strong>
                <span>{localized(stat, "title", language)}</span>
              </div>
            ))}
          </section>
        )}

        {site.statistics.length > 0 && (
          <section className="public-glance">
            <div className="public-section-heading">
              <span>{language === "en" ? "Our Excellence" : "हमारी उत्कृष्टता"}</span>
              <h2>{language === "en" ? "College at a Glance" : "कॉलेज एक नज़र में"}</h2>
              <p>
                {language === "en"
                  ? "Empowering Women Through Excellence in Education, Research, Innovation and Holistic Development."
                  : "शिक्षा, अनुसंधान, नवाचार और समग्र विकास में उत्कृष्टता के माध्यम से महिलाओं को सशक्त बनाना।"}
              </p>
            </div>
            <div className="public-stats public-statistics">
              {site.statistics.map((stat) => (
                <div key={stat.id}>
                  <i className={stat.icon_class || "bi bi-buildings"} aria-hidden="true" />
                  <strong>{stat.count_value}</strong>
                  <span>{localized(stat, "title", language)}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {(site.notices || []).length > 0 || site.events.length > 0 ? (
          <section className="public-campus-updates">
            <div className="public-section-heading">
              <span>{language === "en" ? "Campus Updates" : "कैंपस अपडेट"}</span>
              <h2>{language === "en" ? "Notices & Upcoming Events" : "सूचनाएं और आगामी कार्यक्रम"}</h2>
              <p>
                {language === "en"
                  ? "Stay informed with the latest academic notices, admissions, examinations and upcoming college events."
                  : "नवीनतम शैक्षिक सूचनाएं, प्रवेश, परीक्षा और आगामी कॉलेज कार्यक्रमों से अपडेट रहें।"}
              </p>
            </div>
            <div className="public-updates">
              <div className="public-update-column">
                <div className="public-update-header">
                  <div>
                    <h2><i className="bi bi-megaphone-fill" aria-hidden="true" /> {language === "en" ? "Notice Board" : "सूचना पट्ट"}</h2>
                    <span>{language === "en" ? "Latest Announcements" : "नवीनतम घोषणाएँ"}</span>
                  </div>
                  <Link to="/notice-board" className="public-view-all-link">
                    {language === "en" ? "View All" : "सभी देखें"} <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              {(site.notice || site.notices || []).slice(0, 5).map((notice) => (
                <div className="public-update-row" key={notice.id}>
                  <div>
                    <strong>
                      <Link to="/notice-board">
                        {localized(notice, "title", language)}
                      </Link>
                    </strong>
                    {notice.attachment && (
                      <span className="public-update-file-badge">
                        PDF
                      </span>
                    )}
                    <p>{localized(notice, "description", language)}</p>
                    {notice.attachment && (
                      <a
                        href={uploadPath("uploads/files", notice.attachment)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {language === "en" ? "View notice" : "सूचना देखें"}
                      </a>
                    )}
                  </div>
                  {notice.publish_date && (
                    <span>{formatDate(notice.publish_date)}</span>
                  )}
                </div>
              ))}
            </div>
            <div className="public-update-column">
              <div className="public-update-header">
                <div>
                  <h2><i className="bi bi-calendar-event-fill" aria-hidden="true" /> {language === "en" ? "Upcoming Events" : "आगामी कार्यक्रम"}</h2>
                  <span>{language === "en" ? "Academic & Cultural Activities" : "शैक्षणिक एवं सांस्कृतिक गतिविधियाँ"}</span>
                </div>
                <Link to="/events" className="public-view-all-link">
                  {language === "en" ? "View All" : "सभी देखें"} <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>
              {site.events.slice(0, 5).map((event) => (
                <div className="public-update-row" key={event.id}>
                  {event.event_start_date && (
                    <div className="public-update-event-date" aria-label={formatDate(event.event_start_date)}>
                      <strong>{formatCampusDateParts(event.event_start_date, language).day}</strong>
                      <span>{formatCampusDateParts(event.event_start_date, language).month}</span>
                    </div>
                  )}
                  <div>
                    <strong>
                      <Link to={`/events/${encodeURIComponent(event.id)}`}>
                        {localized(event, "title", language)}
                      </Link>
                    </strong>
                    {event.event_start_date && (
                      <p>
                        <i className="bi bi-clock" aria-hidden="true" />
                        {formatCampusTime(event.event_start_date, language)}
                      </p>
                    )}
                    {event.venue_en && (
                      <p>
                        <i className="bi bi-geo-alt" aria-hidden="text" />
                        {localized(event, "venue", language)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
            </div>
          </section>
        ) : null}

        {site.departments.length > 0 && (
          <section className="public-departments">
            <div className="public-section-heading">
              <span>{language === "en" ? "Academic Excellence" : "शैक्षणिक उत्कृष्टता"}</span>
              <h2>{language === "en" ? "Explore Our Departments" : "हमारे विभागों का अन्वेषण करें"}</h2>
            </div>
            <div className="public-department-grid">
              {site.departments.map((department) => (
                <article key={department.id}>
                  {department.image && (
                    <img
                      src={uploadPath(
                        "uploads/exploredepartments",
                        department.image
                      )}
                      alt=""
                    />
                  )}
                  <h3>{localized(department, "title", language)}</h3>
                  <p>{localized(department, "description", language)}</p>
                </article>
              ))}
            </div>
            <div className="public-section-action">
              <Link to="/explore-departments" className="public-primary-pill">
                {language === "en" ? "View All Departments" : "सभी विभाग देखें"}
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </section>
        )}

        {newsItems.length > 0 && (
          <section className="public-news">
            <div className="public-section-heading">
              <span>{language === "en" ? "Campus Updates" : "कैंपस अपडेट"}</span>
              <h2>{language === "en" ? "Latest News" : "ताज़ा समाचार"}</h2>
            </div>
            <div className="public-news-grid">
              {newsItems.map((item) => {
                const image = uploadPath("uploads/news", item.thumbnail);
                const attachment = uploadPath("uploads/files", item.attachment);
                return (
                  <article className="public-news-card" key={item.id}>
                    {image && (
                      <img
                        src={image}
                        alt=""
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.hidden = true;
                        }}
                      />
                    )}
                    <div className="public-news-card-content">
                      {(item.publishdateext || item.added_date) && (
                        <time>{formatDate(item.publishdateext || item.added_date)}</time>
                      )}
                      <h3>{localized(item, "title", language)}</h3>
                      <p>{plainText(localized(item, "description", language))}</p>
                      {attachment && (
                        <a href={attachment} target="_blank" rel="noopener noreferrer">
                          {language === "en" ? "Open attachment" : "संलग्नक खोलें"}
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="public-section-action">
              <Link to="/news-details" className="public-outline-pill">
                {language === "en" ? "View All News" : "सभी समाचार देखें"}
              </Link>
            </div>
          </section>
        )}

        {testimonials.length > 0 && (
          <section className="public-testimonials">
            <div className="public-section-heading">
              <span>{language === "en" ? "Student Voices" : "छात्रों की राय"}</span>
              <h2>{language === "en" ? "Testimonials" : "प्रशंसापत्र"}</h2>
            </div>
            <div className="public-testimonial-grid">
              {testimonials.map((item) => (
                <article className="public-testimonial-card" key={item.id}>
                  <p>{localized(item, "feedback", language)}</p>
                  <div className="public-testimonial-rating" aria-label={`${item.rating} out of 5 stars`}>
                    {"★".repeat(Math.max(0, Math.min(5, Number(item.rating) || 0)))}
                  </div>
                  <div className="public-testimonial-student">
                    {item.image && (
                      <img
                        src={uploadPath("uploads/testimonials", item.image)}
                        alt=""
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.hidden = true;
                        }}
                      />
                    )}
                    <span>
                      <strong>{localized(item, "student_name", language)}</strong>
                      <small>{localized(item, "course", language)}</small>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {site.gallery.length > 0 && (
          <section className="public-gallery">
            <div className="public-section-heading">
              <span>{language === "en" ? "Campus Life" : "परिसर जीवन"}</span>
              <h2>{language === "en" ? "Explore Our Gallery" : "हमारी चित्रशाला देखें"}</h2>
            </div>
            <div className="public-gallery-grid">
              {site.gallery.map((image) => (
                <figure key={image.id}>
                  {image.attachment ? (
                    <>
                      <img
                        src={uploadPath("uploads/gallery", image.attachment)}
                        alt={localized(image, "title", language)}
                        onError={(event) => {
                          event.currentTarget.hidden = true;
                          event.currentTarget.nextElementSibling.hidden = false;
                        }}
                      />
                      <div className="public-gallery-placeholder" hidden>
                        {localized(image, "title", language)}
                      </div>
                    </>
                  ) : (
                    <div className="public-gallery-placeholder">
                      {localized(image, "title", language)}
                    </div>
                  )}
                </figure>
              ))}
            </div>
            <div className="public-section-action">
              <Link to="/photo-gallery" className="public-primary-pill">
                {language === "en" ? "View All Gallery" : "सभी चित्र देखें"}
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </section>
        )}

        <section className="public-tour">
          <div className="public-tour-card">
            <button type="button" className="public-tour-play" aria-label={language === "en" ? "Watch virtual campus tour" : "वर्चुअल कैंपस टूर देखें"}>
              <i className="bi bi-play-fill" aria-hidden="true" />
            </button>
            <h2>{language === "en" ? "Virtual Campus Tour" : "वर्चुअल कैंपस टूर"}</h2>
            <p>
              {language === "en"
                ? "Take a virtual tour of our classrooms, laboratories, library, auditorium and green campus."
                : "हमारे कक्षाओं, प्रयोगशालाओं, पुस्तकालय, सभागार और हरित परिसर का वर्चुअल टूर लें।"}
            </p>
            <button type="button" className="public-tour-watch">
              {language === "en" ? "Watch Video" : "वीडियो देखें"}
            </button>
          </div>
          <div className="public-achievement-grid">
            <div><strong>15+</strong><span>{language === "en" ? "Gold Medals" : "स्वर्ण पदक"}</span></div>
            <div><strong>50+</strong><span>{language === "en" ? "Research Projects" : "शोध परियोजनाएँ"}</span></div>
            <div><strong>100%</strong><span>{language === "en" ? "Result Excellence" : "परिणाम उत्कृष्टता"}</span></div>
            <div><strong>500+</strong><span>{language === "en" ? "Placement Support" : "प्लेसमेंट सहायता"}</span></div>
          </div>
        </section>

        {importantWebsites.length > 0 && (
          <section className="public-partners">
            <div className="public-section-heading">
              <span>{language === "en" ? "Collaborations" : "सहयोग"}</span>
              <h2>
                {language === "en"
                  ? "Recruiters & Academic Partners"
                  : "रिक्रूटर और एकेडमिक पार्टनर"}
              </h2>
              <p>
                {language === "en"
                  ? "We collaborate with leading organizations, universities and government institutions."
                  : "हम प्रमुख संगठनों, विश्वविद्यालयों और सरकारी संस्थानों के साथ मिलकर काम करते हैं।"}
              </p>
            </div>
            <div className="public-partner-grid">
              {[...importantWebsites, ...importantWebsites].map((website, index) => {
                const title = localized(website, "title", language);
                const image = uploadPath("uploads/impweb", website.attachment);
                if (!image) return null;

                const href = getPartnerHref(website.url);
                const logo = (
                  <img
                    src={image}
                    alt={title}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.hidden = true;
                    }}
                  />
                );

                return href ? (
                  <a
                    href={href}
                    key={`${website.id}-${index}`}
                    title={title}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {logo}
                  </a>
                ) : (
                  <div key={`${website.id}-${index}`} title={title}>
                    {logo}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {defaultPageError && (
          <p className="public-error-state" role="alert">
            {defaultPageError}
          </p>
        )}
        {isPublishedDefaultPage &&
          (defaultPageTitle.trim() || defaultPageDescription.trim()) && (
            <section className="public-home-default-page">
              {defaultPageTitle.trim() && <h2>{defaultPageTitle.trim()}</h2>}
              {defaultPageDescription.trim() && (
                <div
                  className="public-home-default-page-content"
                  dangerouslySetInnerHTML={{ __html: defaultPageDescription }}
                />
              )}
            </section>
          )}

        <section
          className={`public-main public-home-side${sideMenuState.hasMenus ? "" : " is-hidden"}`}
        >
          <aside className="public-sidebar">
            <h2>{language === "en" ? "Side Menu" : "साइड मेन्यू"}</h2>
            <PublicNavigation
              location={3}
              language={language}
              onMenusLoaded={setSideMenuState}
            />
          </aside>
        </section>
        {sideMenuState.error && (
          <p className="public-error-state" role="alert">
            {sideMenuState.error}
          </p>
        )}
    </main>
  );
}
