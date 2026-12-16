
import api from "./api";

// Fetch all active ACL records
export const fetchACLs = async () => {
    const response = await api.get("/acl");
    return response.data;
};

// Fetch active roles for the Privilege Name dropdown
export const fetchACLRoles = async () => {
    const response = await api.get("/acl/roles");
    return response.data;
};

// Fetch active modules for the Module dropdown
export const fetchACLModules = async () => {
    const response = await api.get("/acl/modules");
    return response.data;
};

// Fetch a single ACL record
export const fetchACLById = async (id) => {
    const response = await api.get(`/acl/${id}`);
    return response.data;
};

// Create a new ACL record
export const createACL = async (payload) => {
    const response = await api.post("/acl", payload);
    return response.data;
};

// Update an existing ACL record
export const updateACL = async (id, payload) => {
    const response = await api.put(`/acl/${id}`, payload);
    return response.data;
};

// Delete an ACL record
export const deleteACL = async (id) => {
    const response = await api.delete(`/acl/${id}`);
    return response.data;
};
