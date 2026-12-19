import api from "./api";
import { dedupePendingRequest } from "./dedupePendingRequest.js";

export const fetchPages = (params) => api.get("/pages", { params });

export const fetchPage = (id) => api.get(`/pages/${id}`);

export const createPage = (data) => api.post("/pages", data);

export const updatePage = (id, data) => api.put(`/pages/${id}`, data);

export const setDefaultPage = (id) => api.patch(`/pages/${id}/default`);

export const deletePage = (id) => api.delete(`/pages/${id}`);

export const fetchPublicDefaultPage = () =>
  dedupePendingRequest("public-default-page", () =>
    api.get("/pages/public/default")
  );

export const searchPublicPages = (params) =>
  dedupePendingRequest(
    `public-page-search:${JSON.stringify(params || {})}`,
    () => api.get("/pages/public/search", { params })
  );

export const getPublicPageImageUploadUrl = () =>
  `${api.defaults.baseURL.replace(/\/+$/, "")}/pages/uploads`;

export const fetchPageImages = () => api.get("/pages/uploads");
