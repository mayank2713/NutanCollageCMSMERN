
import api from "./api";

export const fetchRoles = async () => {
  const response = await api.get("/roles");
  return response.data;
};

export const fetchRoleMenuTree = async () => {
  const response = await api.get("/roles/menus/tree");
  return response.data;
};

export const fetchRoleById = async (id) => {
  const response = await api.get(`/roles/${id}`);
  return response.data;
};

export const createRole = async (roleData) => {
  const response = await api.post("/roles", roleData);
  return response.data;
};

export const updateRole = async (id, roleData) => {
  const response = await api.put(`/roles/${id}`, roleData);
  return response.data;
};
