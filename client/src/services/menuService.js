
import api from "./api";

// Fetch hierarchical menu tree
export const fetchMenuTree = async () => {
  const response = await api.get("/menus/tree");
  return response.data;
};

// Fetch all menu records
export const fetchAllMenus = async () => {
  const response = await api.get("/menus");
  return response.data;
};

// Create menu
export const createMenu = async (payload) => {
  const response = await api.post("/menus", payload);
  return response.data;
};

// Update menu
export const updateMenu = async (menuId, payload) => {
  const response = await api.put(`/menus/${menuId}`, payload);
  return response.data;
};

// Delete menu
export const deleteMenu = async (menuId) => {
  const response = await api.delete(`/menus/${menuId}`);
  return response.data;
};

// Save menu hierarchy and ordering
export const saveMenuHierarchy = async (menuItems) => {
  const response = await api.put("/menus/reorder", {
    menuItems,
  });

  return response.data;
};
