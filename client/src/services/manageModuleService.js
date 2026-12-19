import api from "./api";

export const fetchManageModuleRecords = (moduleKey, params = {}) =>
  api.get(`/manage-modules/${moduleKey}`, { params });

export const fetchManageModuleOptions = (moduleKey, params = {}) =>
  api.get(`/manage-modules/${moduleKey}/options`, { params });

export const fetchManageModuleRecord = (moduleKey, id) =>
  api.get(`/manage-modules/${moduleKey}/${id}`);

export const createManageModuleRecord = (moduleKey, payload) =>
  api.post(`/manage-modules/${moduleKey}`, payload, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const updateManageModuleRecord = (moduleKey, id, payload) =>
  api.put(`/manage-modules/${moduleKey}/${id}`, payload, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const deleteManageModuleRecord = (moduleKey, id) =>
  api.delete(`/manage-modules/${moduleKey}/${id}`);

export const restoreManageModuleRecord = (moduleKey, id) =>
  api.post(`/manage-modules/${moduleKey}/${id}/restore`);

export const permanentlyDeleteManageModuleRecord = (moduleKey, id) =>
  api.delete(`/manage-modules/${moduleKey}/${id}/permanent`);

export const updateManageModuleOrder = (moduleKey, id, order_preference) =>
  api.put(`/manage-modules/${moduleKey}/${id}/order`, { order_preference });
