
import api from "./api";

export const fetchAccessLists = async () => {
  const response = await api.get("/access-list");
  return response.data;
};

export const fetchAccessListMenus = async () => {
  const response = await api.get("/access-list/menus");
  return response.data;
};

export const deleteAccessList = async (id) => {
  const response = await api.delete(`/access-list/${id}`);
  return response.data;
};

export const fetchAccessListById = async (id) => {
  const response = await api.get(`/access-list/${id}`);
  return response.data;
};

export const saveAccessList = async (payload) => {
  const response = await api.post("/access-list", payload);
  return response.data;
};

export const updateAccessList = async (id, payload) => {
  const response = await api.put(`/access-list/${id}`, payload);
  return response.data;
};
