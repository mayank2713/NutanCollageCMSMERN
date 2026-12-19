import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { getPublicMenu } from "../../services/publicMenuService";

function getHref(menu) {
  if (menu.page_module_link === 4) return "#";
  if (menu.page_module_link === 1 && menu.resolved_url) {
    const slug = String(menu.resolved_url).split("/").filter(Boolean).pop();
    return `/page/${slug}`;
  }
  if (menu.page_module_link === 2 && menu.resolved_url) {
    const modulePath = String(menu.resolved_url)
      .replace(/^\/+|\/+$/g, "")
      .split("/")
      .map(encodeURIComponent)
      .join("/");
    return `/module/${modulePath}`;
  }
  if (menu.page_module_link === 3) {
    const url = String(menu.custom_url || "").trim();
    if (!url || url === "#") return "#";
    if (/^home$/i.test(url.replace(/^\/+|\/+$/g, ""))) return "/";
    if (/^(javascript:|data:)/i.test(url)) return "#";
    if (/^(https?:)?\/\//i.test(url) || url.startsWith("#")) return url;
    return `/${url.replace(/^\/+/, "")}`;
  }
  if (!menu.resolved_url) return "#";
  return `/${String(menu.resolved_url).replace(/^\/+/, "")}`;
}

function normalizePathname(pathname) {
  let normalized = String(pathname || "/");
  try {
    normalized = decodeURI(normalized);
  } catch {
    // Keep malformed path encodings comparable without breaking navigation.
  }
  return normalized.replace(/\/+$/, "").toLowerCase() || "/";
}

function getInternalPath(href) {
  if (!href || href === "#" || /^(javascript:|data:)/i.test(href)) return null;
  try {
    const target = new URL(href, window.location.origin);
    return target.origin === window.location.origin
      ? normalizePathname(target.pathname)
      : null;
  } catch {
    return null;
  }
}

function isMenuActive(menu, pathname) {
  const hrefPath = getInternalPath(getHref(menu));
  const currentPath = normalizePathname(pathname);
  if (
    hrefPath &&
    (currentPath === hrefPath ||
      (hrefPath !== "/" && currentPath.startsWith(`${hrefPath}/`)))
  ) {
    return true;
  }
  return Boolean(menu.children?.some((child) => isMenuActive(child, pathname)));
}

function buildTree(menus) {
  const byId = new Map(menus.map((menu) => [Number(menu.id), { ...menu, children: [] }]));
  const roots = [];
  byId.forEach((menu) => {
    const parentId = Number(menu.parent_id || 0);
    if (parentId && byId.has(parentId)) {
      byId.get(parentId).children.push(menu);
    } else {
      roots.push(menu);
    }
  });
  return roots.sort((a, b) => Number(a.menu_order) - Number(b.menu_order));
}

function MenuItem({ menu, language, location, pathname, onNavigate }) {
  const label = language === "hi" ? menu.title_hi : menu.title_en;
  const target = Number(menu.tab_same_new) === 2 ? "_blank" : undefined;
  const rel = target === "_blank" ? "noopener noreferrer" : undefined;
  const href = getHref(menu);
  const hrefPath = getInternalPath(href);
  const isCurrentPage =
    hrefPath !== null && hrefPath === normalizePathname(pathname);
  const isActive = isMenuActive(menu, pathname);
  const children = menu.children || [];
  const submenuClass =
    location === 1 ? "public-submenu" : "public-side-submenu";
  const [expanded, setExpanded] = useState(false);
  const toggleLabel = language === "hi"
    ? `${label} उपमेन्यू टॉगल करें`
    : `Toggle ${label} submenu`;

  if (Number(menu.page_module_link) === 4) {
    return (
      <li
        className={`public-menu-html${children.length ? " public-menu-dropdown has-children" : ""}${isActive ? " active" : ""}${expanded ? " is-expanded" : ""}`}
      >
        <div dangerouslySetInnerHTML={{ __html: menu.html_block || "" }} />
        {children.length > 0 && (
          <>
            <button
              className="public-menu-expand"
              type="button"
              aria-label={toggleLabel}
              aria-expanded={expanded}
              onClick={() => setExpanded((value) => !value)}
            >
              <i className="fa fa-chevron-down" aria-hidden="true" />
            </button>
            <ul className={submenuClass}>
              {children.map((child) => (
                <MenuItem
                  key={child.id}
                  menu={child}
                  language={language}
                  location={location}
                  pathname={pathname}
                  onNavigate={onNavigate}
                />
              ))}
            </ul>
          </>
        )}
      </li>
    );
  }

  if (children.length) {
    return (
      <li
        className={`${location === 1 ? "public-menu-dropdown" : "public-menu-item"}${isActive ? " active" : ""}${expanded ? " is-expanded" : ""}`}
      >
        <div className="public-menu-parent-row">
          <a
            href={href}
            target={target}
            rel={rel}
            className={`public-menu-link${isActive ? " active" : ""}`}
            aria-current={isCurrentPage ? "page" : undefined}
            onClick={onNavigate}
          >
            {menu.icon_class && <i className={menu.icon_class} />} {label}
          </a>
          <button
            className="public-menu-expand"
            type="button"
            aria-label={toggleLabel}
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            <i className="fa fa-chevron-down" aria-hidden="true" />
          </button>
        </div>
        <ul className={submenuClass}>
          {children.map((child) => (
            <MenuItem
              key={child.id}
              menu={child}
              language={language}
              location={location}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </li>
    );
  }

  return (
    <li className="public-menu-item">
      <a
        href={href}
        target={target}
        rel={rel}
        className={`public-menu-link${isActive ? " active" : ""}`}
        aria-current={isCurrentPage ? "page" : undefined}
        onClick={onNavigate}
      >
        {menu.icon_class && <i className={menu.icon_class} />} {label}
      </a>
    </li>
  );
}

export default function PublicNavigation({
  id,
  location,
  language = "en",
  onMenusLoaded,
  isOpen = false,
  onNavigate,
}) {
  const currentLocation = useLocation();
  const [menus, setMenus] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPublicMenu(location)
      .then((response) => {
        if (active) {
          const nextMenus = response.data || [];
          setMenus(nextMenus);
          onMenusLoaded?.({ hasMenus: nextMenus.length > 0, error: "" });
        }
      })
      .catch((err) => {
        if (active) {
          const message = err.response?.data?.message || "Unable to load menu.";
          setError(message);
          onMenusLoaded?.({ hasMenus: false, error: message });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [location, onMenusLoaded]);

  const tree = useMemo(() => buildTree(menus), [menus]);

  if (error) {
    return (
      <p className="public-navigation-error" role="alert">
        {error}
      </p>
    );
  }

  const className =
    location === 1
      ? `public-top-navigation${isOpen ? " is-open" : ""}`
      : location === 2
        ? "public-footer-navigation"
        : "public-side-navigation";

  return (
    <nav
      id={id}
      className={className}
      aria-label={`${location === 1 ? "Top" : location === 2 ? "Footer" : "Side"} navigation`}
    >
      <ul>
        {loading ? (
          <li className="public-menu-empty" role="status">
            {language === "hi" ? "लोड हो रहा है…" : "Loading menu…"}
          </li>
        ) : tree.length ? (
          tree.map((menu) => (
            <MenuItem
              key={menu.id}
              menu={menu}
              language={language}
              location={location}
              pathname={currentLocation.pathname}
              onNavigate={onNavigate}
            />
          ))
        ) : (
          <li className="public-menu-empty">
            {language === "hi" ? "कोई मेन्यू उपलब्ध नहीं है।" : "No menu items available."}
          </li>
        )}
      </ul>
    </nav>
  );
}
