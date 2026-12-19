import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getPublicModuleBySlug,
  getPublicModuleRecordById,
} from "../services/publicMenuService";
import usePublicSite from "../hooks/usePublicSite";
import {
  getLocalizedValue,
  getPublicAssetPath,
  getSafePublicLink,
} from "../utils/publicSiteUtils";

export default function PublicDepartmentDetailPage() {
  const params = useParams();
  const id = params.id || params["*"];
  const { language } = usePublicSite();
  const [record, setRecord] = useState(null);
  const [related, setRelated] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      getPublicModuleRecordById("explore-departments", id),
      getPublicModuleBySlug("explore-departments"),
    ])
      .then(([recordResponse, moduleResponse]) => {
        if (!active) return;
        setRecord(recordResponse.data);
        setRelated(moduleResponse.data?.content?.records || []);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              (language === "hi" ? "विभाग उपलब्ध नहीं है।" : "Department not found.")
          );
        }
      });
    return () => {
      active = false;
    };
  }, [id, language]);

  const title = getLocalizedValue(record, "title", language);
  const description = getLocalizedValue(record, "description", language);
  const features = getLocalizedValue(record, "features", language);
  const badge = getLocalizedValue(record, "badge_text", language);
  const image = record?.image
    ? getPublicAssetPath("uploads/exploredepartments", record.image)
    : "";
  const link = getSafePublicLink(record?.link);
  const relatedDepartments = useMemo(
    () => related
      .filter((item) => String(item.id) !== String(record?.id))
      .slice(0, 5),
    [record?.id, related]
  );

  return (
    <main id="main-content" className="public-main public-service-page public-about-page public-about-page--department-detail">
      <article className="public-content">
        <nav className="public-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">{language === "hi" ? "मुख पृष्ठ" : "Home"}</Link>
          <span aria-hidden="true"> / </span>
          <Link to="/explore-departments">
            {language === "hi" ? "विभाग अन्वेषण" : "Explore Departments"}
          </Link>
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
          <p role="status">
            {language === "hi" ? "विभाग लोड हो रहा है..." : "Loading department..."}
          </p>
        ) : (
          <>
            <h1>{title}</h1>
            {badge && <p className="public-event-meta">{badge}</p>}
            {image && (
              <img
                className="public-module-record-image"
                src={image}
                alt={title}
                loading="lazy"
              />
            )}
            {description && <p>{description}</p>}
            {features && (
              <p>
                <strong>{language === "hi" ? "विशेषताएँ: " : "Features: "}</strong>
                {features}
              </p>
            )}
            {(record.students_count || record.faculty_count) && (
              <p>
                {record.students_count && (
                  <span>
                    <strong>{language === "hi" ? "छात्र: " : "Students: "}</strong>
                    {record.students_count}
                  </span>
                )}
                {record.students_count && record.faculty_count && " · "}
                {record.faculty_count && (
                  <span>
                    <strong>{language === "hi" ? "संकाय: " : "Faculty: "}</strong>
                    {record.faculty_count}
                  </span>
                )}
              </p>
            )}
            {link && link !== "#" && (
              <a href={link} target="_blank" rel="noopener noreferrer">
                {language === "hi" ? "विभाग लिंक खोलें" : "Open department link"}
              </a>
            )}
            {relatedDepartments.length > 0 && (
              <section>
                <h2>{language === "hi" ? "अन्य विभाग" : "Other Departments"}</h2>
                <ul>
                  {relatedDepartments.map((item) => (
                    <li key={item.id}>
                      <Link to={`/explore-departments/did/${item.id}`}>
                        {getLocalizedValue(item, "title", language)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </article>
    </main>
  );
}
