import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

/**
 * Fetch available stores that have Zoho Books configurations.
 * GET /api/admin/stores/with-books-config/
 */
export const fetchStoresWithBooksConfig = async () => {
  try {
    const response = await api.get(ENDPOINTS.ZOHO_BOOKS.WITH_BOOKS_CONFIG);
    return response.data;
  } catch (err) {
    console.error("[fetchStoresWithBooksConfig] error:", err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

/**
 * Fetch stores that do not have Zoho Books configurations.
 * GET /api/admin/stores/without-books-config/
 */
export const fetchStoresWithoutBooksConfig = async () => {
  try {
    const response = await api.get(ENDPOINTS.ZOHO_BOOKS.WITHOUT_BOOKS_CONFIG);
    return response.data;
  } catch (err) {
    console.error("[fetchStoresWithoutBooksConfig] error:", err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

/**
 * Fetch Zoho Books configuration details.
 * Can be filtered by store_id, e.g., GET /api/admin/zoho-books-config/?store_id=2
 * @param {Object} params - Query parameters, e.g., { store_id: 2 }
 */
export const fetchZohoBooksConfig = async (params = {}) => {
  try {
    const response = await api.get(ENDPOINTS.ZOHO_BOOKS.CONFIG, { params });
    return response.data;
  } catch (err) {
    console.error("[fetchZohoBooksConfig] error:", err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

/**
 * Create a new Zoho Books / Journal configuration.
 * POST /api/admin/zoho-books-config/
 * @param {Object} data - The configuration payload
 */
export const createZohoBooksConfig = async (data) => {
  try {
    const response = await api.post(ENDPOINTS.ZOHO_BOOKS.CONFIG, data);
    return response.data;
  } catch (err) {
    console.error("[createZohoBooksConfig] error:", err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

/**
 * Edit Zoho Books / Journal configuration of a store.
 * PATCH /api/admin/zoho-books-config/
 * Can accept query params (like store_id) or payload data depending on API implementation.
 * @param {Object} data - The payload containing updates
 * @param {Object} params - Optional query params (e.g. { store_id: 2 })
 */
export const updateZohoBooksConfig = async (data, params = {}) => {
  try {
    const response = await api.patch(ENDPOINTS.ZOHO_BOOKS.CONFIG, data, { params });
    return response.data;
  } catch (err) {
    console.error("[updateZohoBooksConfig] error:", err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};

/**
 * Delete Zoho Books configuration of a store.
 * DELETE /api/admin/zoho-books-config/
 * Usually requires identifying the store via query parameters, e.g. ?store_id=2
 * @param {Object} params - Query parameters identifying the config (e.g. { store_id: 2 })
 */
export const deleteZohoBooksConfig = async (params = {}) => {
  try {
    const response = await api.delete(ENDPOINTS.ZOHO_BOOKS.CONFIG, { params });
    return response.data;
  } catch (err) {
    console.error("[deleteZohoBooksConfig] error:", err?.response?.status, JSON.stringify(err?.response?.data));
    throw err;
  }
};
