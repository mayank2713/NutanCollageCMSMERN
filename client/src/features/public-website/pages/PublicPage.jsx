import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import PublicNavigation from "../components/navigation/PublicNavigation";
import { getPublicPageBySlug } from "../services/publicMenuService";
import { applyPublicPageMetadata } from "../utils/publicPageMetadata";
import usePublicSite from "../hooks/usePublicSite";

export default function PublicPage() {
  const { slug } = useParams();
  return <PublicPageView key={slug} slug={slug} />;
}

function PublicPageView({ slug }) {
  const { language } = usePublicSite();
  const [page, setPage] = useState(null);
  const [error, setError] = useState("");
  const [sideMenuState, setSideMenuState] = useState({
    hasMenus: false,
    error: "",
  });

  useEffect(() => {
    let active = true;
    getPublicPageBySlug(slug)
      .then((response) => {
        if (active) setPage(response.data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              (language === "hi" ? "पृष्ठ उपलब्ध नहीं है।" : "Page not found.")
          );
        }
      });
    return () => {
      active = false;
    };
  }, [slug, language]);

  const title = page
    ? language === "hi"
      ? page.page_title_hi
      : page.page_title_en
    : "";
  const content = page
    ? language === "hi"
      ? page.page_description_hi
      : page.page_description_en
    : "";
  const isIntroductionPage =
    String(page?.page_url || slug || "").toLowerCase() === "about-commission";
  const isAboutPage = isIntroductionPage ||
    ["admission", "iqac", "contact-us"].includes(
      String(page?.page_url || slug || "").toLowerCase()
    );

  useEffect(() => {
    if (!page) return undefined;
    return applyPublicPageMetadata(page, title);
  }, [page, title]);

  return (
      <main
        id="main-content"
        className={`public-main public-page-main${sideMenuState.hasMenus ? "" : " without-sidebar"}${isAboutPage ? " public-about-page public-about-page--page" : ""}${isIntroductionPage ? " public-about-page--introduction" : ""}`}
      >
        <aside className={`public-sidebar${sideMenuState.hasMenus ? "" : " is-hidden"}`}>
          <PublicNavigation
            location={3}
            language={language}
            onMenusLoaded={setSideMenuState}
          />
        </aside>
        <article className="public-content public-page-content">
          {sideMenuState.error && (
            <p className="public-error-state" role="alert">
              {sideMenuState.error}
            </p>
          )}
          {error ? (
            <p role="alert">{error}</p>
          ) : !page ? (
            <p role="status">
              {language === "hi" ? "पृष्ठ लोड हो रहा है..." : "Loading page..."}
            </p>
          ) : (
            <>
              {isAboutPage ? (
                <div className="public-about-toolbar">
                  <nav className="public-breadcrumb" aria-label="Breadcrumb">
                    <Link to="/">{language === "hi" ? "मुख पृष्ठ" : "Home"}</Link>
                    <span aria-hidden="true"> / </span>
                    <span>{title}</span>
                  </nav>
                  <button
                    className="public-about-print"
                    type="button"
                    onClick={() => window.print()}
                  >
                    <span className="fa fa-print" aria-hidden="true" />
                    {language === "hi" ? "प्रिंट करें" : "Print"}
                  </button>
                </div>
              ) : (
                <nav className="public-breadcrumb" aria-label="Breadcrumb">
                  <Link to="/">{language === "hi" ? "मुख पृष्ठ" : "Home"}</Link>
                  <span aria-hidden="true"> / </span>
                  <span>{title}</span>
                </nav>
              )}
              <h1>{title}</h1>
              <div dangerouslySetInnerHTML={{ __html: content || "" }} />
            </>
          )}
        </article>
      </main>
  );
}

