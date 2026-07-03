import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// Fetch all available permissions
export const fetchPermissions = async () => {
  const response = await api.get(ENDPOINTS.ROLES.PERMISSIONS);
  return response.data;
};

// Fetch all roles
export const fetchRoles = async (params = {}) => {
  const response = await api.get(ENDPOINTS.ROLES.LIST, { params });
  return response.data;
};

// Create a custom role
export const createRole = async (data) => {
  try {
    const response = await api.post(ENDPOINTS.ROLES.LIST, data);
    return response.data;
  } catch (err) {
    console.error('[createRole] error:', err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

// Update role permissions
export const updateRole = async (id, data) => {
  try {
    const response = await api.patch(ENDPOINTS.ROLES.DETAILS(id), data);
    return response.data;
  } catch (err) {
    console.error('[updateRole] error:', err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

// Fetch role details by ID
export const fetchRoleDetails = async (id) => {
  try {
    const response = await api.get(ENDPOINTS.ROLES.DETAILS(id));
    return response.data;
  } catch (err) {
    console.error('[fetchRoleDetails] error:', err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};
