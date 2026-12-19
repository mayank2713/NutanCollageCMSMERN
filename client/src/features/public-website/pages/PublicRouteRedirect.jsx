import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { resolvePublicRoute } from "../services/publicMenuService";
import usePublicSite from "../hooks/usePublicSite";

export default function PublicRouteRedirect() {
  const { pathname } = useLocation();
  return <PublicRouteRedirectView key={pathname} pathname={pathname} />;
}

function PublicRouteRedirectView({ pathname }) {
  const { language } = usePublicSite();
  const [destination, setDestination] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    resolvePublicRoute(pathname)
      .then((response) => {
        if (active) setDestination(response.data?.destination || "");
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              (language === "hi" ? "पृष्ठ उपलब्ध नहीं है।" : "Public page not found.")
          );
        }
      });

    return () => {
      active = false;
    };
  }, [pathname, language]);

  if (destination) {
    return <Navigate to={destination} replace />;
  }

  return (
    <main id="main-content" className="public-route-status" role={error ? "alert" : "status"}>
      {error ||
        (language === "hi" ? "पृष्ठ लोड हो रहा है..." : "Loading page...")}
    </main>
  );
}
