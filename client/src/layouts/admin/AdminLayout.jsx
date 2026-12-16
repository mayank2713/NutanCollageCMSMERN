
import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "../../components/common/Sidebar";
import Topbar from "../../components/common/Topbar";
import Breadcrumb from "../../components/common/Breadcrumb";

function AdminLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed((previousState) => !previousState);
  };

  return (
    <div
      className={`admin-layout ${
        sidebarCollapsed ? "sidebar-collapsed" : ""
      }`}
    >
      <Sidebar collapsed={sidebarCollapsed} />

      <div className="admin-main">
        <Topbar onToggleSidebar={toggleSidebar} />

        <main className="admin-content">
          <Breadcrumb />
          <Outlet />
        </main>

        <footer className="admin-footer">
          Copyright © 2026. NUTANCOLLAGE CMS. All rights reserved.
        </footer>
      </div>
    </div>
  );
}

export default AdminLayout;
