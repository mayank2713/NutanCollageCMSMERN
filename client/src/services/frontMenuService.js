
import api from "./api.js";

const BASE_URL = "/front-menu";

export const fetchFrontMenus = async (location) => {
  const response = await api.get(BASE_URL, {
    params: location ? { location } : {},
  });
  return response.data;
};

export const fetchFrontMenuOptions = async () => {
  const response = await api.get(`${BASE_URL}/options`);
  return response.data;
};

export const fetchFrontMenu = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

export const createFrontMenu = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

export const updateFrontMenu = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

export const saveFrontMenuHierarchy = async (data) => {
  const response = await api.put(`${BASE_URL}/hierarchy`, { data });
  return response.data;
};

export const deleteFrontMenu = async (id) => {
  const response = await api.delete(`${BASE_URL}/${id}`);
  return response.data;
};
