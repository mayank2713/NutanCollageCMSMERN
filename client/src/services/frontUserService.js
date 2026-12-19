import api from "./api";

export const fetchFrontUsers = (params = {}) =>
  api.get("/front-users", { params });

export const fetchFrontUser = (userId) =>
  api.get(`/front-users/${userId}`);

export const updateFrontUser = (userId, payload) =>
  api.patch(`/front-users/${userId}`, payload);
