import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPublicModuleRecordById } from "../services/publicMenuService";
import usePublicSite from "../hooks/usePublicSite";
import { getLocalizedValue, getPublicAssetPath } from "../utils/publicSiteUtils";

export default function PublicWhatsNewDetailPage() {
  const { id } = useParams();
  const { language } = usePublicSite();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getPublicModuleRecordById("whats-new", id)
      .then((response) => {
        if (active) setRecord(response.data);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              (language === "hi" ? "विवरण उपलब्ध नहीं है।" : "What's New item not found.")
          );
        }
      });
    return () => {
      active = false;
    };
  }, [id, language]);

  const title = getLocalizedValue(record, "title", language);
  const attachment = record?.attachment
    ? getPublicAssetPath("uploads/files", record.attachment)
    : "";
  const localizedAttachment = language === "hi"
    ? record?.attachment_hi
    : record?.attachment_en;
  const localizedAttachmentHref = localizedAttachment
    ? getPublicAssetPath("uploads/files", localizedAttachment)
    : "";

  return (
    <main id="main-content" className="public-main public-service-page">
      <article className="public-content">
        <nav className="public-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">{language === "hi" ? "मुख पृष्ठ" : "Home"}</Link>
          <span aria-hidden="true"> / </span>
          <Link to="/whats-new">{language === "hi" ? "नया क्या है" : "What's New"}</Link>
          {record && (
            <>
              <span aria-hidden="true"> / </span>
              <span>{title}</span>
            </>
          )}
        </nav>
        {error ? (
          <p role="alert">{error}</p>
        ) : !record ? (
          <p role="status">{language === "hi" ? "विवरण लोड हो रहा है..." : "Loading item..."}</p>
        ) : (
          <>
            <h1>{title}</h1>
            {(localizedAttachmentHref || attachment) && (
              <p>
                <a
                  className="public-module-record-link"
                  href={localizedAttachmentHref || attachment}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {language === "hi" ? "संलग्नक डाउनलोड करें" : "Download attachment"}
                </a>
              </p>
            )}
          </>
        )}
      </article>
    </main>
  );
}
