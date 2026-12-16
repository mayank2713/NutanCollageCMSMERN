import api from "./api";

const BASE_URL = "/menu-modules";

export const fetchMenuModules = async () => {
  const response = await api.get(BASE_URL);
  return response.data;
};

export const fetchMenuModule = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createMenuModule = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};



export const updateMenuModule = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const deleteMenuModule = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};