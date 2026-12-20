
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../features/auth/AuthContext";

import {
  Menu,
  User,
  ChevronDown,
  KeyRound,
  Power,
  Maximize,
  Minimize,
} from "lucide-react";

function Topbar({ onToggleSidebar }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const { admin, logout, roleName } = useAuth();
  const navigate = useNavigate();

  // Keep fullscreen button state synchronized with browser
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen operation failed:", error);
    }

    setDropdownOpen(false);
  };

  // Logout using backend session authentication
  const handleLogout = async () => {
    setDropdownOpen(false);

    try {
      await logout();
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return (
    <header className="admin-topbar">
      {/* Left section */}
      <div className="topbar-left">
        <button
          className="topbar-menu"
          type="button"
          aria-label="Toggle sidebar"
          title="Toggle Sidebar"
          onClick={onToggleSidebar}
        >
          <Menu size={23} />
        </button>

        <div className="topbar-welcome">
          Welcome {Number(admin?.admin_upm_id) === 1 ? "Superadmin" : roleName || "User"}
          {admin?.admin_username ? `(${admin.admin_username})` : ""}
        </div>
      </div>

      {/* Right section */}
      <div className="topbar-actions">
        <a href="/" className="visit-site">
          Visit Site
        </a>

        <div className="user-menu-wrapper">
          <button
            type="button"
            className={`user-dropdown ${dropdownOpen ? "active" : ""}`}
            onClick={() => setDropdownOpen((previous) => !previous)}
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
          >
            <User size={17} />
            <span>User</span>
            <ChevronDown
              size={14}
              className={dropdownOpen ? "dropdown-arrow-open" : ""}
            />
          </button>

          {dropdownOpen && (
            <>
              <button
                type="button"
                className="dropdown-backdrop"
                aria-label="Close user menu"
                onClick={() => setDropdownOpen(false)}
              />

              <div className="user-dropdown-menu">
                <Link
                  to="/admin/profile"
                  className="user-dropdown-item"
                  onClick={() => setDropdownOpen(false)}
                >
                  <User size={17} />
                  <span>My Profile</span>
                </Link>

                <Link
                  to="/admin/change-password"
                  className="user-dropdown-item"
                  onClick={() => setDropdownOpen(false)}
                >
                  <KeyRound size={17} />
                  <span>Change Password</span>
                </Link>

                <button
                  type="button"
                  className="user-dropdown-item"
                  onClick={handleLogout}
                >
                  <Power size={17} />
                  <span>Log Out</span>
                </button>

                <button
                  type="button"
                  className="user-dropdown-item"
                  onClick={toggleFullscreen}
                >
                  {isFullscreen ? (
                    <Minimize size={17} />
                  ) : (
                    <Maximize size={17} />
                  )}
                  <span>
                    {isFullscreen ? "Exit Full Screen" : "Full Screen"}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Topbar;
