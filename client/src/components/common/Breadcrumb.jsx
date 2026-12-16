
import { Link, useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { getAdminMenuItemById } from "../../config/adminMenu";

function Breadcrumb() {
  const location = useLocation();
  const path = location.pathname;

  // Dashboard has no breadcrumb
  if (path === "/admin/dashboard") {
    return null;
  }

  // Extract the menu ID from the route
  const menuId = path.split("/").pop();

  // Retrieve menu information from the central configuration
  const menu = getAdminMenuItemById(menuId);

  if (!menu) {
    return (
      <div className="admin-breadcrumb">
        <Link to="/admin/dashboard" className="breadcrumb-home">
          Dashboard
        </Link>
      </div>
    );
  }

  // Parent information is already included in the central configuration
  const parentLabel = menu.parentLabel;

  return (
    <div className="admin-breadcrumb">
      <Link to="/admin/dashboard" className="breadcrumb-home">
        Dashboard
      </Link>

      <ChevronRight
        size={14}
        className="breadcrumb-separator"
      />

      {parentLabel && (
        <>
          <span className="breadcrumb-parent">
            {parentLabel}
          </span>

          <ChevronRight
            size={14}
            className="breadcrumb-separator"
          />
        </>
      )}

      <span className="breadcrumb-current">
        {menu.label}
      </span>
    </div>
  );
}

export default Breadcrumb;
