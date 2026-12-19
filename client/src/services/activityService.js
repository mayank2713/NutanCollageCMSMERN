import api from "./api";

export const fetchActivityOverview = (params = {}) =>
  api.get("/activities/overview", { params });

export const fetchActivityOptions = (params = {}) =>
  api.get("/activities/options", { params });

export const fetchActivityRecords = (params = {}) =>
  api.get("/activities/records", { params });

export const fetchActivityRecord = (id) =>
  api.get(`/activities/records/${id}`);

export const createActivityRecord = (payload) =>
  api.post("/activities/records", payload);

export const updateActivityRecord = (id, payload) =>
  api.put(`/activities/records/${id}`, payload);

export const deleteActivityRecord = (id) =>
  api.delete(`/activities/records/${id}`);

export const fetchActivityBudget = (outputId, departmentId) =>
  api.get(`/activities/budgets/${outputId}/${departmentId}`);

export const createActivityBudget = (payload) =>
  api.post("/activities/budgets", payload);

export const exportActivityOverview = (payload) =>
  api.post("/activities/overview/export", payload, {
    responseType: "blob",
  });

export const exportActivityRecords = (payload) =>
  api.post("/activities/records/export", payload, {
    responseType: "blob",
  });
