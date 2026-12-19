import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPublicModuleRecordById } from "../services/publicMenuService";
import usePublicSite from "../hooks/usePublicSite";
import { getLocalizedValue, getPublicAssetPath } from "../utils/publicSiteUtils";

export default function PublicMessageBoardDetailPage() {
  const params = useParams();
  const id = params.id || params["*"];
  const { language, site } = usePublicSite();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getPublicModuleRecordById("message-board", id)
      .then((response) => {
        if (active) setRecord(response.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              (language === "hi" ? "संदेश उपलब्ध नहीं है।" : "Message not found.")
          );
        }
      });
    return () => {
      active = false;
    };
  }, [id, language]);

  const title = getLocalizedValue(record, "title", language);
  const designation = getLocalizedValue(record, "designation", language);
  const heading = getLocalizedValue(record, "heading", language);
  const message = getLocalizedValue(record, "message", language);
  const attachment = record?.attachment
    ? getPublicAssetPath("uploads/files", record.attachment)
    : "";
  const signature = record?.signature
    ? getPublicAssetPath("uploads/files", record.signature)
    : "";
  const updatedDate = record?.edit_date || record?.added_date;
  const formattedDate = updatedDate
    ? new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }).format(new Date(updatedDate))
    : "";
  const partners = site?.importantWebsites || [];

  return (
    <>
      <main id="main-content" className="public-main public-message-detail-page">
        <h1 className="public-message-detail-title">
          {language === "hi" ? "नेतृत्व का संदेश" : "Message from Leadership"}
          <span aria-hidden="true" />
        </h1>
        <article className="public-content public-message-detail-card">
          <div className="public-message-detail-toolbar">
            <nav className="public-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">{language === "hi" ? "मुख पृष्ठ" : "Home"}</Link>
              <span aria-hidden="true"> / </span>
              <Link to="/message-board">
                {language === "hi" ? "संदेश" : "Message Board"}
              </Link>
              {record && (
                <>
                  <span aria-hidden="true"> / </span>
                  <span>{language === "hi" ? "संदेश" : "Message"}</span>
                </>
              )}
            </nav>
            {record && (
              <button
                type="button"
                className="public-message-detail-print"
                onClick={() => window.print()}
              >
                <i className="fa fa-print" aria-hidden="true" />
                {language === "hi" ? "प्रिंट" : "Print"}
              </button>
            )}
          </div>
          {error ? (
            <p role="alert">{error}</p>
          ) : !record ? (
            <p className="public-message-detail-loading" role="status">
              {language === "hi" ? "संदेश लोड हो रहा है..." : "Loading message..."}
            </p>
          ) : (
            <section className="public-message-detail">
              <aside className="public-message-leader">
                {attachment && (
                  <img
                    className="public-message-leader-photo"
                    src={attachment}
                    alt={title}
                    loading="lazy"
                  />
                )}
                {title && <h2>{title}</h2>}
                {designation && <p>{designation}</p>}
                {signature && (
                  <img
                    className="public-message-signature"
                    src={signature}
                    alt={language === "hi" ? "हस्ताक्षर" : "Signature"}
                    loading="lazy"
                  />
                )}
                {formattedDate && (
                  <p className="public-message-last-updated">
                    <strong>
                      {language === "hi" ? "अंतिम अद्यतन:" : "Last Updated:"}
                    </strong>{" "}
                    {formattedDate}
                  </p>
                )}
              </aside>
              <div className="public-message-quote">
                {heading && <h2>{heading}</h2>}
                {message && (
                  <div
                    className="public-service-description"
                    dangerouslySetInnerHTML={{ __html: message }}
                  />
                )}
              </div>
            </section>
          )}
        </article>
      </main>
      {partners.length > 0 && (
        <section className="public-message-partners">
          <div className="public-section-heading">
            <span>{language === "en" ? "Collaborations" : "सहयोग"}</span>
            <h2>
              {language === "en"
                ? "Recruiters & Academic Partners"
                : "रिक्रूटर और शैक्षणिक भागीदार"}
            </h2>
            <p>
              {language === "en"
                ? "We collaborate with leading organizations, universities and government institutions."
                : "हम प्रमुख संगठनों, विश्वविद्यालयों और सरकारी संस्थानों के साथ मिलकर काम करते हैं।"}
            </p>
          </div>
          <div className="public-message-partner-grid">
            {partners.map((partner) => {
              const partnerTitle =
                language === "hi"
                  ? partner.title_hi || partner.title_en
                  : partner.title_en || partner.title_hi;
              const partnerImage = partner.attachment
                ? getPublicAssetPath("uploads/impweb", partner.attachment)
                : "";
              return partnerImage ? (
                <div key={partner.id}>
                  <img src={partnerImage} alt={partnerTitle || ""} loading="lazy" />
                </div>
              ) : null;
            })}
          </div>
        </section>
      )}
    </>
  );
}
