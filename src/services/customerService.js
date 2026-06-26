import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// Strip undefined / null / "" from query params
const clean = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );

// ── GET /api/admin/customers/?status=active&search=JASIL&page=1&page_size=6
export const getCustomers = async ({ status = "", search = "", page = 1, pageSize = 20 } = {}) => {
  const response = await api.get(ENDPOINTS.CUSTOMERS.LIST, {
    params: clean({ status, search, page, page_size: pageSize }),
  });
  return response.data;
};

// Alias
export const getAllCustomers = getCustomers;

// ── GET /api/admin/customers/?id=3  (single customer detail)
export const getCustomerDetails = async (customerId) => {
  const response = await api.get(ENDPOINTS.CUSTOMERS.DETAILS(customerId));
  return response.data;
};

// ── PATCH /api/admin/customers/status/?id=1  { status: "active"|"inactive"|"blocked" }
export const updateCustomerStatus = async (customerId, payload) => {
  const response = await api.patch(ENDPOINTS.CUSTOMERS.STATUS_UPDATE(customerId), payload);
  return response.data;
};

// ── GET /api/admin/customers/orders/?id=6
export const getCustomerOrders = async (customerId) => {
  const response = await api.get(ENDPOINTS.CUSTOMERS.ORDERS(customerId));
  return response.data;
};

// ── GET /api/admin/customers/super-coins/?id=4
export const getCustomerSuperCoins = async (customerId) => {
  const response = await api.get(ENDPOINTS.CUSTOMERS.SUPER_COINS(customerId));
  return response.data;
};
