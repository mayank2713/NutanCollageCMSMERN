import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PublicNavigation from "../components/navigation/PublicNavigation";
import usePublicSite from "../hooks/usePublicSite";
import { searchPublicPages } from "../../../services/pageService";

export default function PublicPageSearch() {
  const { language } = usePublicSite();
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [results, setResults] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sideMenuState, setSideMenuState] = useState({ hasMenus: false, error: "" });

  useEffect(() => {
    if (!query) return undefined;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setLoading(true);
        setError("");
        return searchPublicPages({ q: query, page });
      })
      .then((response) => {
        if (!active || !response) return;
        setResults(response.data.data || []);
        setPagination(response.data.pagination);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              (language === "hi" ? "पृष्ठ खोजे नहीं जा सके।" : "Unable to search pages.")
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, query, language]);

  const submit = (event) => {
    event.preventDefault();
    setPage(1);
    setQuery(queryInput.trim());
  };

  return (
    <main
      id="main-content"
      className={`public-main public-page-main public-about-page public-about-page--search${sideMenuState.hasMenus ? "" : " without-sidebar"}`}
    >
      <aside className={`public-sidebar${sideMenuState.hasMenus ? "" : " is-hidden"}`}>
        <PublicNavigation location={3} language={language} onMenusLoaded={setSideMenuState} />
      </aside>
      <article className="public-content public-page-content">
        {sideMenuState.error && <p className="public-error-state" role="alert">{sideMenuState.error}</p>}
        <nav className="public-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">{language === "hi" ? "मुख पृष्ठ" : "Home"}</Link>
          <span aria-hidden="true"> / </span>
          <span>{language === "hi" ? "पृष्ठ खोजें" : "Search Pages"}</span>
        </nav>
        <h1>{language === "hi" ? "पृष्ठ खोजें" : "Search Pages"}</h1>
        <form className="public-page-search-form" onSubmit={submit}>
          <label htmlFor="public-page-search">
            {language === "hi" ? "खोज शब्द" : "Search term"}
          </label>
          <div>
            <input
              id="public-page-search"
              type="search"
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              maxLength={100}
              required
            />
            <button type="submit">{language === "hi" ? "खोजें" : "Search"}</button>
          </div>
        </form>

        {error && <p className="public-error-state" role="alert">{error}</p>}
        {!query ? null : loading ? (
          <p role="status">{language === "hi" ? "खोज जारी है..." : "Searching pages..."}</p>
        ) : query && results.length === 0 ? (
          <p>{language === "hi" ? "कोई परिणाम नहीं मिला।" : "No results found."}</p>
        ) : query ? (
          <div className="public-page-search-results">
            {results.map((result) => (
              <article key={result.page_id} className="public-page-search-result">
                <h2>
                  <Link to={`/page/${encodeURIComponent(result.page_url)}`}>
                    {language === "hi" ? result.page_title_hi : result.page_title_en}
                  </Link>
                </h2>
                <p>{result.meta_desc || result.page_url}</p>
              </article>
            ))}
          </div>
        ) : null}

        {pagination.totalPages > 1 && (
          <div className="public-page-search-pagination">
            <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              {language === "hi" ? "पिछला" : "Previous"}
            </button>
            <span>{page} / {pagination.totalPages}</span>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((value) => value + 1)}
            >
              {language === "hi" ? "अगला" : "Next"}
            </button>
          </div>
        )}
      </article>
    </main>
  );
}
