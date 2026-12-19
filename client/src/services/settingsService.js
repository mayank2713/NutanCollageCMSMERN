import api from "./api";

export async function fetchWebsiteSettings() {
  const response = await api.get("/settings");
  return response.data;
}

export async function fetchWebsiteSettingsRecords() {
  const response = await api.get("/settings/records");
  return response.data;
}

export async function fetchWebsiteSettingsById(id) {
  const response = await api.get(`/settings/${encodeURIComponent(id)}`);
  return response.data;
}

export async function createWebsiteSettings(payload) {
  const response = await api.post("/settings", payload);
  return response.data;
}

export async function updateWebsiteSettings(id, formData) {
  const response = await api.put(`/settings/${encodeURIComponent(id)}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  if (!response.data?.success || !response.data?.data) {
    throw new Error(
      response.data?.message || "Website Settings update was not confirmed by the server."
    );
  }
  return response.data;
}

export async function fetchWebsiteSettingsUploads() {
  const response = await api.get("/settings/uploads");
  return response.data;
}

export async function clearWebsiteSettingsUpload(name) {
  const response = await api.delete(
    `/settings/uploads/${encodeURIComponent(name)}`,
    { data: { confirm: true } }
  );
  return response.data;
}

export async function fetchWebsiteSettingsImages() {
  const response = await api.get("/settings/editor-images");
  return response.data;
}

export async function fetchWebsiteSettingsFiles() {
  const response = await api.get("/settings/editor-files");
  return response.data;
}

export const getWebsiteSettingsImageUploadUrl = () =>
  `${api.defaults.baseURL.replace(/\/+$/, "")}/settings/editor-images`;

export const getWebsiteSettingsFileUploadUrl = () =>
  `${api.defaults.baseURL.replace(/\/+$/, "")}/settings/editor-files`;
