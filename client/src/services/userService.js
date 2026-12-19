
import api from "./api";

export const fetchUsers = async (filters = {}) => {
  const response = await api.get("/users", {
    params: {
      roleId: filters.roleId || "",
      status: filters.status || "",
      search: filters.search || "",
      page: filters.page || 1,
    },
  });

  return response.data;
};

export const exportUsersToExcel = async (filters = {}) => {
  const response = await api.get("/users/export/excel", {
    params: {
      roleId: filters.roleId || "",
      status: filters.status || "",
      search: filters.search || "",
    },
    responseType: "blob",
  });

  return response.data;
};

export const fetchUserById = async (userId) => {
  const response = await api.get(`/users/${userId}`);
  return response.data?.data ?? response.data;
};

export const fetchUserHistory = async (userId) => {
  const response = await api.get(`/users/${userId}/history`);
  return response.data;
};

export const updateUser = async (userId, payload) => {
  const response = await api.put(`/users/${userId}`, payload);
  return response.data;
};

export const fetchDesignations = async (roleId) => {
  const response = await api.get("/admin-mapping/designations", {
    params: { roleId },
  });

  return response.data;
};

export const fetchDepartments = async () => {
  const response = await api.get("/admin-mapping/departments");
  return response.data;
};

export const fetchActivePrivilege = async () => {
  const response = await api.get("/privilege-context");
  return response.data?.data?.privilege || null;
};

export const deleteUser = async (userId, { confirmSuperAdmin = false } = {}) => {
  const response = await api.delete(`/users/${userId}`, {
    data: { confirmSuperAdmin },
  });
  return response.data;
};
