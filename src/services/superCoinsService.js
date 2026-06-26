import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// ── GET /api/admin/super-coins/summary/
// Returns overall super-coins stats (total issued, redeemed, outstanding balance, etc.)
export const getSuperCoinsSummary = async () => {
  const response = await api.get(ENDPOINTS.SUPER_COINS.SUMMARY);
  return response.data;
};

// ── GET /api/admin/super-coins/customers/?id=8
// Returns super-coins transaction history and balance for a single customer
export const getSuperCoinsCustomer = async (customerId) => {
  const response = await api.get(ENDPOINTS.SUPER_COINS.CUSTOMER(customerId));
  return response.data;
};

// ── GET /api/admin/super-coins/settings/
// Returns current super-coins configuration (earn rate, expiry days, max redemption %, etc.)
export const getSuperCoinsSettings = async () => {
  const response = await api.get(ENDPOINTS.SUPER_COINS.SETTINGS);
  return response.data;
};

// ── POST /api/admin/super-coins/settings/
// Updates super-coins configuration
export const updateSuperCoinsSettings = async (data) => {
  try {
    const response = await api.post(ENDPOINTS.SUPER_COINS.SETTINGS, data);
    return response.data;
  } catch (err) {
    console.error(
      "[updateSuperCoinsSettings] status:", err?.response?.status,
      "body:", JSON.stringify(err?.response?.data)
    );
    throw err;
  }
};
