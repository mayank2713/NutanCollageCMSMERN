
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ModulePageLayout from "../../components/common/ModulePageLayout";
import ModulePageHeader from "../../components/common/ModulePageHeader";
import Button from "../../components/common/Button";
import {
  fetchFrontMenus,
  deleteFrontMenu,
} from "../../services/frontMenuService";
import "../../styles/front-menu.css";

const LOCATIONS = [
  { id: 1, label: "Top Menu" },
  { id: 2, label: "Footer Menu" },
  { id: 3, label: "Side Menu" },
];

const CONTENT_TYPES = {
  1: "Page",
  2: "Module",
  3: "Custom Link",
  4: "Custom HTML",
};

function FrontMenuManagement() {
  const navigate = useNavigate();
  const [location, setLocation] = useState(1);
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadMenus = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetchFrontMenus(location);
      setMenus(response.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load Front Menu.");
    } finally {
      setLoading(false);
    }
  }, [location]);

  useEffect(() => {
    loadMenus();
  }, [loadMenus]);

  const handleDelete = async (menu) => {
    const confirmed = window.confirm(
      `Delete "${menu.title_en}" and all its child menu entries?`
    );
    if (!confirmed) return;

    try {
      setError("");
      setNotice("");
      const response = await deleteFrontMenu(menu.id);
      setNotice(response.message || "Menu deleted successfully.");
      await loadMenus();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete menu.");
    }
  };

  const locationLabel =
    LOCATIONS.find((item) => item.id === location)?.label || "Front Menu";

  return (
    <ModulePageLayout>
      <ModulePageHeader
        title="Front Menu Management"
        description="Manage the public website's Top, Footer and Side navigation menus."
        actions={
          <Button onClick={() => navigate("/admin/front-menu/new")}>
            Add Menu
          </Button>
        }
      />

      <div className="front-menu-tabs">
        {LOCATIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={location === item.id ? "active" : ""}
            onClick={() => {
              setLocation(item.id);
              setNotice("");
              setError("");
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice && <div className="front-menu-alert success">{notice}</div>}
      {error && <div className="front-menu-alert error">{error}</div>}

      <div className="front-menu-card">
        <div className="front-menu-card-heading">
          <h2>{locationLabel}</h2>
          <span>{menus.length} records</span>
        </div>

        {loading ? (
          <div className="front-menu-empty">Loading menu records...</div>
        ) : menus.length === 0 ? (
          <div className="front-menu-empty">No menu records found.</div>
        ) : (
          <div className="front-menu-table-wrap">
            <table className="front-menu-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>English Title</th>
                  <th>Hindi Title</th>
                  <th>Content Type</th>
                  <th>Parent ID</th>
                  <th>Order</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {menus.map((menu) => (
                  <tr key={menu.id}>
                    <td>{menu.id}</td>
                    <td>{menu.title_en}</td>
                    <td>{menu.title_hi}</td>
                    <td>{CONTENT_TYPES[menu.page_module_link] || "Unknown"}</td>
                    <td>{menu.parent_id || 0}</td>
                    <td>{menu.menu_order}</td>
                    <td className="front-menu-actions">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/admin/front-menu/${menu.id}/edit`)
                        }
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="delete"
                        onClick={() => handleDelete(menu)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ModulePageLayout>
  );
}

export default FrontMenuManagement;
