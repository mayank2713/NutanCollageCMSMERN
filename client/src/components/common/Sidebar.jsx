
import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Folder, LayoutDashboard } from "lucide-react";
import "font-awesome/css/font-awesome.min.css";

import api from "../../services/api";
import { useAuth } from "../../features/auth/AuthContext";

// --------------------------------------------------
// Convert flat database menu records into a tree
// --------------------------------------------------
const buildMenuTree = (menus = []) => {
  const menuMap = new Map();

  menus.forEach((menu) => {
    menuMap.set(Number(menu.id), {
      ...menu,
      id: Number(menu.id),
      p_menu_id: Number(menu.p_menu_id || 0),
      children: [],
    });
  });

  const roots = [];

  menuMap.forEach((menu) => {
    const parent = menuMap.get(menu.p_menu_id);

    if (parent && parent.id !== menu.id) {
      parent.children.push(menu);
    } else {
      roots.push(menu);
    }
  });

  const sortMenus = (items) => {
    items.sort(
      (a, b) =>
        Number(a.s_order || 0) - Number(b.s_order || 0) ||
        Number(a.id) - Number(b.id)
    );

    items.forEach((item) => sortMenus(item.children));
  };

  sortMenus(roots);

  return roots;
};

const flattenMenuTree = (menus = []) =>
  menus.flatMap(({ children = [], ...menu }) => [
    menu,
    ...flattenMenuTree(children),
  ]);

// --------------------------------------------------
// Identify Dashboard menu
// --------------------------------------------------
const getMenuPath = (menu) => {
  const name = String(menu.menu_name || "").trim().toLowerCase();
  const controller = String(menu.controller_name || "").toLowerCase();

  if (
    name === "dashboard" ||
    controller.includes("dashboard")
  ) {
    return "/admin/dashboard";
  }

  return `/admin/menu/${menu.id}`;
};

// --------------------------------------------------
// Render database-defined menu icons
// --------------------------------------------------
const MenuIcon = ({ item, size = 19 }) => {
  const iconClass = String(item.icon_class || "").trim();
  const iconClasses = iconClass.split(/\s+/).filter(Boolean);

  // Convert legacy Bootstrap Glyphicons to Lucide equivalents.
  if (iconClasses.includes("glyphicon-dashboard")) {
    return <LayoutDashboard size={size} aria-hidden="true" />;
  }

  if (iconClasses.includes("glyphicon-folder-close")) {
    return <Folder size={size} aria-hidden="true" />;
  }

  // Preserve the original Font Awesome classes stored in the database.
  if (iconClasses.includes("fa") && iconClasses.some((name) => name.startsWith("fa-"))) {
    return (
      <i
        className={iconClass}
        aria-hidden="true"
        style={{
          fontSize: `${size}px`,
          width: `${size}px`,
          minWidth: `${size}px`,
          textAlign: "center",
          flexShrink: 0,
        }}
      />
    );
  }

  return <Folder size={size} aria-hidden="true" />;
};

// --------------------------------------------------
// Recursive sidebar component
// --------------------------------------------------
function MenuBranch({
  item,
  collapsed,
  expandedMenus,
  toggleMenu,
  hoveredMenuId,
  setHoveredMenuId,
  openFlyout,
  closeFlyout,
  cancelClose,
  scheduleClose,
  flyoutTop,
  level = 0,
}) {
  const location = useLocation();

  const children = item.children || [];
  const hasChildren = children.length > 0;
  const isExpanded = expandedMenus.includes(item.id);
  const isHovered = hoveredMenuId === item.id;

  const path = getMenuPath(item);

  const isActive =
    location.pathname === path ||
    location.pathname.startsWith(`${path}/`);

  const menuLabel = item.menu_name || `Menu ${item.id}`;

  // A nested item rendered inside a collapsed flyout needs
  // flyout-specific styling, not collapsed sidebar styling.
  const isFlyoutItem = collapsed && level > 0;

  return (
    <div className="sidebar-section" key={item.id}>
      {hasChildren ? (
        <>
          <button
            type="button"
            className={`${
              isFlyoutItem ? "sidebar-flyout-group" : "sidebar-group"
            } ${
              isExpanded && !collapsed ? "open" : ""
            } ${isActive ? "active-parent" : ""}`}
            style={
              isFlyoutItem
                ? undefined
                : { paddingLeft: `${12 + level * 12}px` }
            }
            onMouseEnter={(event) => {
              if (collapsed && level === 0) {
                openFlyout(event, item.id);
              }
            }}
            onFocus={(event) => {
              if (collapsed && level === 0) {
                openFlyout(event, item.id);
              }
            }}
            onClick={() => {
              if (collapsed && level === 0) {
                setHoveredMenuId((previous) =>
                  previous === item.id ? null : item.id
                );
              } else {
                toggleMenu(item.id);
              }
            }}
            aria-expanded={collapsed ? isHovered : isExpanded}
            title={collapsed ? menuLabel : undefined}
          >
            {!isFlyoutItem && <MenuIcon item={item} size={19} />}

            <span>{menuLabel}</span>

            {(!collapsed || isFlyoutItem) && (
              <ChevronDown
                className={`sidebar-chevron ${
                  isExpanded ? "rotated" : ""
                }`}
                size={14}
              />
            )}
          </button>

          {!collapsed && isExpanded && (
            <div className="sidebar-children">
              {children.map((child) => (
                <MenuBranch
                  key={child.id}
                  item={child}
                  collapsed={false}
                  expandedMenus={expandedMenus}
                  toggleMenu={toggleMenu}
                  hoveredMenuId={hoveredMenuId}
                  setHoveredMenuId={setHoveredMenuId}
                  openFlyout={openFlyout}
                  closeFlyout={closeFlyout}
                  cancelClose={cancelClose}
                  scheduleClose={scheduleClose}
                  flyoutTop={flyoutTop}
                  level={level + 1}
                />
              ))}
            </div>
          )}

          {isFlyoutItem && isExpanded && (
            <div className="sidebar-flyout-children">
              {children.map((child) => (
                <MenuBranch
                  key={child.id}
                  item={child}
                  collapsed={true}
                  expandedMenus={expandedMenus}
                  toggleMenu={toggleMenu}
                  hoveredMenuId={hoveredMenuId}
                  setHoveredMenuId={setHoveredMenuId}
                  openFlyout={openFlyout}
                  closeFlyout={closeFlyout}
                  cancelClose={cancelClose}
                  scheduleClose={scheduleClose}
                  flyoutTop={flyoutTop}
                  level={level + 1}
                />
              ))}
            </div>
          )}

          {collapsed && level === 0 && isHovered && (
            <div
              className="sidebar-flyout"
              style={{ "--flyout-top": `${flyoutTop}px` }}
              onMouseEnter={cancelClose}
              onMouseLeave={scheduleClose}
            >
              <div className="sidebar-flyout-title">
                {menuLabel}
              </div>

              {children.map((child) => (
                <MenuBranch
                  key={child.id}
                  item={child}
                  collapsed={true}
                  expandedMenus={expandedMenus}
                  toggleMenu={toggleMenu}
                  hoveredMenuId={hoveredMenuId}
                  setHoveredMenuId={setHoveredMenuId}
                  openFlyout={openFlyout}
                  closeFlyout={closeFlyout}
                  cancelClose={cancelClose}
                  scheduleClose={scheduleClose}
                  flyoutTop={flyoutTop}
                  level={1}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <NavLink
          to={path}
          end
          title={collapsed ? menuLabel : undefined}
          onClick={closeFlyout}
          className={({ isActive: linkActive }) =>
            isFlyoutItem
              ? `sidebar-flyout-link ${
                  linkActive ? "active" : ""
                }`
              : `sidebar-link ${
                  linkActive ? "active" : ""
                }`
          }
          style={
            isFlyoutItem
              ? undefined
              : { paddingLeft: `${12 + level * 12}px` }
          }
        >
          {!isFlyoutItem && <MenuIcon item={item} size={19} />}

          <span>{menuLabel}</span>
        </NavLink>
      )}
    </div>
  );
}

// --------------------------------------------------
// Main Sidebar
// --------------------------------------------------
function Sidebar({ collapsed = false }) {
  const [adminLogoUrl, setAdminLogoUrl] = useState("");

  useEffect(() => {
    let active = true;
    const loadAdminLogo = () => {
      api
        .get("/front-menu/public/site")
        .then((res) => {
          const logoFile = res?.data?.data?.settings?.admin_logo;
          if (active && logoFile) {
            setAdminLogoUrl(`/uploads/logo/${logoFile}?v=${Date.now()}`);
          }
        })
        .catch(() => {});
    };
    loadAdminLogo();
    window.addEventListener("admin-logo-updated", loadAdminLogo);
    return () => {
      active = false;
      window.removeEventListener("admin-logo-updated", loadAdminLogo);
    };
  }, []);
  const location = useLocation();
  const closeTimer = useRef(null);
  const { setRoleFromPrivilege } = useAuth();

  const [menuItems, setMenuItems] = useState([]);
  const [expandedMenus, setExpandedMenus] = useState([]);
  const [hoveredMenuId, setHoveredMenuId] = useState(null);
  const [flyoutTop, setFlyoutTop] = useState(100);

  const [loading, setLoading] = useState(true);
  const [menuError, setMenuError] = useState("");

  // --------------------------------------------------
  // Fetch menus for the active privilege
  // --------------------------------------------------
  const loadPrivilegeMenus = useCallback(async () => {
    try {
      const response = await api.get("/privilege-context");

      setMenuError("");
      setRoleFromPrivilege(
        response.data?.data?.privilege?.role_name || ""
      );
      const privilege = response.data?.data?.privilege;
      let menus = privilege?.menus || [];

      if (Number(privilege?.primary_role_id) === 1) {
        const allMenusResponse = await api.get("/menus/tree");
        const allMenus = flattenMenuTree(
          allMenusResponse.data?.data || []
        );
        const adminMaster = allMenus.find(
          (menu) =>
            String(menu.menu_name || "").trim().toLowerCase() ===
            "admin master"
        );

        if (!adminMaster) {
          throw new Error("Admin Master menu was not found.");
        }

        const adminMasterIds = new Set([Number(adminMaster.id)]);

        for (const menu of allMenus) {
          if (adminMasterIds.has(Number(menu.p_menu_id))) {
            adminMasterIds.add(Number(menu.id));
          }
        }

        const menuById = new Map(
          menus.map((menu) => [Number(menu.id), menu])
        );

        allMenus
          .filter((menu) =>
            adminMasterIds.has(Number(menu.id))
          )
          .forEach((menu) => {
            menuById.set(Number(menu.id), menu);
          });

        menus = [...menuById.values()];
      }

      const tree = buildMenuTree(menus);

      setMenuItems(tree);

      // Automatically expand ancestors of the current page.
      const findActiveParents = (items, parents = []) => {
        for (const item of items) {
          const path = getMenuPath(item);

          const matches =
            location.pathname === path ||
            location.pathname.startsWith(`${path}/`);

          if (matches) {
            return parents;
          }

          const result = findActiveParents(
            item.children || [],
            [...parents, item.id]
          );

          if (result) {
            return result;
          }
        }

        return null;
      };

      const activeParents = findActiveParents(tree);

      if (activeParents) {
        setExpandedMenus(activeParents);
      }
    } catch (error) {
      console.error(
        "Failed to load privilege menus:",
        error.response?.data || error.message
      );

      setRoleFromPrivilege("");
      setMenuItems([]);
      setMenuError(
        error.response?.data?.message ||
          "Unable to load menu permissions."
      );
    } finally {
      setLoading(false);
    }
  }, [location.pathname, setRoleFromPrivilege]);

  useEffect(() => {
    const requestTimer = window.setTimeout(() => {
      loadPrivilegeMenus();
    }, 0);

    return () => {
      window.clearTimeout(requestTimer);
      if (closeTimer.current) {
        window.clearTimeout(closeTimer.current);
      }
    };
  }, [loadPrivilegeMenus]);

  // --------------------------------------------------
  // Expand / collapse menus
  // --------------------------------------------------
  const toggleMenu = (menuId) => {
    setExpandedMenus((previous) =>
      previous.includes(menuId)
        ? previous.filter((id) => id !== menuId)
        : [...previous, menuId]
    );
  };

  // --------------------------------------------------
  // Collapsed sidebar flyout handling
  // --------------------------------------------------
  const cancelClose = () => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const scheduleClose = () => {
    cancelClose();

    closeTimer.current = window.setTimeout(() => {
      setHoveredMenuId(null);
    }, 180);
  };

  const openFlyout = (event, menuId) => {
    cancelClose();

    const rect = event.currentTarget.getBoundingClientRect();

    setFlyoutTop(
      Math.max(
        8,
        Math.min(rect.top, window.innerHeight - 120)
      )
    );

    setHoveredMenuId(menuId);
  };

  const closeFlyout = () => {
    cancelClose();
    setHoveredMenuId(null);
  };

  return (
    <aside
      className={`admin-sidebar ${
        collapsed ? "collapsed" : ""
      }`}
      onMouseLeave={collapsed ? scheduleClose : undefined}
    >
      <div className="sidebar-brand">
        <div className="brand-logo">
          <img
            src={adminLogoUrl || "/logo.png"}
            alt="Nutan College Logo"
            style={{ objectFit: "contain" }}
            onError={(e) => {
              if (e.currentTarget.src !== `${window.location.origin}/logo.png`) {
                e.currentTarget.src = "/logo.png";
              }
            }}
          />
        </div>

        <div>
          <h2>NUTANCOLLAGE CMS</h2>
        </div>
      </div>

      <nav className="sidebar-navigation">
        {loading ? (
          <div className="sidebar-section">
            <span>Loading menus...</span>
          </div>
        ) : menuError ? (
          <div className="sidebar-section">
            <span>{menuError}</span>
          </div>
        ) : menuItems.length === 0 ? (
          <div className="sidebar-section">
            <span>No menus assigned.</span>
          </div>
        ) : (
          menuItems.map((item) => (
            <MenuBranch
              key={item.id}
              item={item}
              collapsed={collapsed}
              expandedMenus={expandedMenus}
              toggleMenu={toggleMenu}
              hoveredMenuId={hoveredMenuId}
              setHoveredMenuId={setHoveredMenuId}
              openFlyout={openFlyout}
              closeFlyout={closeFlyout}
              cancelClose={cancelClose}
              scheduleClose={scheduleClose}
              flyoutTop={flyoutTop}
            />
          ))
        )}
      </nav>
    </aside>
  );
}

export default Sidebar;
