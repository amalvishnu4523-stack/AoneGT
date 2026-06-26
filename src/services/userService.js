import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// Fetch all dashboard users (admins + employees)
export const fetchUsersList = async (params = {}) => {
  const response = await api.get(ENDPOINTS.USERS.LIST, { params });
  return response.data;
};

// Fetch single user details by ID
export const fetchUserDetails = async (id) => {
  const response = await api.get(ENDPOINTS.USERS.DETAILS(id));
  return response.data;
};

// Create a new dashboard user
export const createUser = async (data) => {
  try {
    const response = await api.post(ENDPOINTS.USERS.CREATE, data);
    return response.data;
  } catch (err) {
    console.error('[createUser] error:', err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

// Update a user's role or details
export const updateUser = async (id, data) => {
  try {
    const response = await api.patch(ENDPOINTS.USERS.DETAILS(id), data);
    return response.data;
  } catch (err) {
    console.error('[updateUser] error:', err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

// Deactivate a user account (remove dashboard access)
export const deactivateUser = async (id) => {
  try {
    const response = await api.patch(ENDPOINTS.USERS.DEACTIVATE(id));
    return response.data;
  } catch (err) {
    console.error('[deactivateUser] error:', err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

// Reactivate a previously deactivated user account
export const reactivateUser = async (id) => {
  try {
    const response = await api.patch(ENDPOINTS.USERS.REACTIVATE(id));
    return response.data;
  } catch (err) {
    console.error('[reactivateUser] error:', err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

// Permanently delete a user account
export const deleteUser = async (id) => {
  try {
    const response = await api.delete(ENDPOINTS.USERS.DETAILS(id));
    return response.data;
  } catch (err) {
    console.error('[deleteUser] error:', err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};
