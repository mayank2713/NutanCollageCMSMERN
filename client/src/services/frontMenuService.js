
import api from "./api.js";
import { dedupePendingRequest } from "./dedupePendingRequest.js";

const BASE_URL = "/front-menu";

function fetchPublicRequest(key, url, config) {
  return dedupePendingRequest(key, () => api.get(url, config));
}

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

export const fetchPublicFrontMenus = async (location) => {
  const response = await fetchPublicRequest(
    `menus:${location}`,
    `${BASE_URL}/public/${location}`
  );
  return response.data;
};

export const fetchPublicPage = async (slug) => {
  const response = await fetchPublicRequest(
    `page:${slug}`,
    `${BASE_URL}/public/page/${encodeURIComponent(slug)}`
  );
  return response.data;
};

export const fetchPublicSiteData = async () => {
  const response = await fetchPublicRequest(
    "site",
    `${BASE_URL}/public/site`
  );
  return response.data;
};

export const fetchPublicService = async (id) => {
  const response = await fetchPublicRequest(
    `service:${id}`,
    `${BASE_URL}/public/service/${encodeURIComponent(id)}`
  );
  return response.data;
};

export const fetchPublicEvent = async (id) => {
  const response = await fetchPublicRequest(
    `event:${id}`,
    `${BASE_URL}/public/event/${encodeURIComponent(id)}`
  );
  return response.data;
};

export const fetchPublicModule = async (slug) => {
  const response = await fetchPublicRequest(
    `module:${slug}`,
    `${BASE_URL}/public/module`,
    { params: { slug } }
  );
  return response.data;
};

export const fetchPublicModuleRecord = async (moduleKey, id) => {
  const response = await fetchPublicRequest(
    `public-record:${moduleKey}:${id}`,
    `${BASE_URL}/public/record/${encodeURIComponent(moduleKey)}/${encodeURIComponent(id)}`
  );
  return response.data;
};

export const submitPublicFeedback = async (data) => {
  const response = await api.post(`${BASE_URL}/public/feedback`, data);
  return response.data;
};

export const fetchPublicRoute = async (path) => {
  const response = await fetchPublicRequest(
    `route:${path}`,
    `${BASE_URL}/public/resolve`,
    { params: { path } }
  );
  return response.data;
};
