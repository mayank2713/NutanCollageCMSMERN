import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  FileText,
  Users,
} from "lucide-react";
import api from "../../services/api";
import "../../styles/dashboard.css";

const SHORTCUTS = [
  {
    menuId: 5,
    label: "Manage Pages",
    description: "Create & edit website pages",
    to: "/admin/menu/5",
    icon: FileText,
  },
  {
    menuId: 4,
    label: "User Management",
    description: "Manage admin accounts & roles",
    to: "/admin/menu/4",
    icon: Users,
  },
  {
    menuId: 23,
    label: "Notice Board",
    description: "Publish & update notices",
    to: "/admin/menu/23",
    icon: Bell,
  },
  {
    menuId: 363,
    label: "Manage Events",
    description: "Schedule & manage events",
    to: "/admin/menu/363",
    icon: Calendar,
  },
];

function extractModuleCount(settled) {
  if (settled.status !== "fulfilled") return null;
  const records = settled.value?.data?.data?.content?.records;
  return Array.isArray(records) ? records.length : null;
}

function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pages: null,
    notices: null,
    events: null,
    departments: null,
  });
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [allowedMenuIds, setAllowedMenuIds] = useState(new Set());

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      api.get("/pages", { params: { page: 1, limit: 1 } }),
      api.get("/front-menu/public/module/notice-board"),
      api.get("/front-menu/public/module/events"),
      api.get("/front-menu/public/module/explore-departments"),
      api.get("/privilege-context"),
    ]).then(([pagesRes, noticesRes, eventsRes, deptsRes, privRes]) => {
      if (!active) return;

      const pagesCount =
        pagesRes.status === "fulfilled"
          ? (pagesRes.value?.data?.pagination?.total ??
            (Array.isArray(pagesRes.value?.data?.data)
              ? pagesRes.value.data.data.length
              : null))
          : null;

      setStats({
        pages: pagesCount,
        notices: extractModuleCount(noticesRes),
        events: extractModuleCount(eventsRes),
        departments: extractModuleCount(deptsRes),
      });

      if (privRes.status === "fulfilled") {
        const priv = privRes.value?.data?.data?.privilege || {};
        setIsSuperAdmin(Number(priv.primary_role_id) === 1);
        const ids = Array.isArray(priv.menu_ids)
          ? priv.menu_ids.map((id) => Number(id))
          : Array.isArray(priv.menus)
            ? priv.menus.map((m) => Number(m.id ?? m))
            : [];
        setAllowedMenuIds(new Set(ids));
      }

      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const visibleShortcuts = SHORTCUTS.filter(
    (item) => isSuperAdmin || allowedMenuIds.has(item.menuId)
  );

  const statCards = [
    { label: "Total Pages", value: stats.pages, icon: FileText },
    { label: "Active Notices", value: stats.notices, icon: Bell },
    { label: "Upcoming Events", value: stats.events, icon: Calendar },
    { label: "Active Departments", value: stats.departments, icon: Building2 },
  ];

  return (
    <div className="cms-dashboard">
      <header className="cms-dashboard-header">
        <div>
          <h2>Dashboard</h2>
          <p>College CMS Overview</p>
        </div>
      </header>

      <section aria-label="Quick Statistics">
        <div className="cms-dashboard-stats">
          {statCards.map(({ label, value, icon: Icon }) => (
            <div className="cms-dashboard-stat-card" key={label}>
              <span className="cms-dashboard-stat-icon" aria-hidden="true">
                <Icon size={20} />
              </span>
              <div>
                <div className="cms-dashboard-stat-value">
                  {loading ? "…" : value !== null ? value : "—"}
                </div>
                <div className="cms-dashboard-stat-label">{label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="cms-dashboard-panel" aria-label="Quick Access">
        <div className="cms-dashboard-panel-header">
          <h3 className="cms-dashboard-section-title">Quick Access</h3>
        </div>
        {visibleShortcuts.length === 0 ? (
          <p className="cms-dashboard-empty">
            No quick access shortcuts available for your role.
          </p>
        ) : (
          <div className="cms-dashboard-shortcuts">
            {visibleShortcuts.map(({ label, description, to, icon: Icon }) => (
              <Link key={to} to={to} className="cms-dashboard-shortcut">
                <div className="cms-dashboard-shortcut-top">
                  <span className="cms-dashboard-shortcut-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <ArrowRight size={16} className="cms-dashboard-shortcut-arrow" aria-hidden="true" />
                </div>
                <div className="cms-dashboard-shortcut-body">
                  <span className="cms-dashboard-shortcut-title">{label}</span>
                  <span className="cms-dashboard-shortcut-desc">{description}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
