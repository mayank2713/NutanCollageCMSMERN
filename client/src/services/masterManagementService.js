import api from "./api";

export const fetchMasterRecords = (type, includeDeleted = false) =>
  api.get(`/masters/${type}`, {
    params: { includeDeleted },
  });

export const createMasterRecord = (type, payload) =>
  api.post(`/masters/${type}`, payload);

export const updateMasterRecord = (type, id, payload) =>
  api.put(`/masters/${type}/${id}`, payload);

export const deleteMasterRecord = (type, id) =>
  api.delete(`/masters/${type}/${id}`);

export const restoreMasterRecord = (type, id) =>
  api.post(`/masters/${type}/${id}/restore`);

export const permanentlyDeleteMasterRecord = (type, id) =>
  api.delete(`/masters/${type}/${id}/permanent`);

export const fetchPortalMaintenance = (params = {}) =>
  api.get("/masters/portal-maintenance", { params });

export const createPortalMaintenanceEntry = (payload) =>
  api.post("/masters/portal-maintenance", payload);
