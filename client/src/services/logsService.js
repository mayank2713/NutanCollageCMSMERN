import api from "./api";

export const fetchAuditLogs = async (params = {}) => {
  const response = await api.get("/logs", { params });
  return response.data;
};

export const exportAuditLogsCsv = async (params = {}) => {
  const response = await api.get("/logs/export", {
    params,
    responseType: "blob",
  });
  return response.data;
};
