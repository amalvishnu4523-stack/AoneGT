import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// Helper: strip undefined / null / "" so they don't appear in the query string
const clean = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );

// GET /api/admin/orders/?page=1&search=...&status=...&store_id=...&period=...
export const getAllOrders = async (params = {}) => {
  const response = await api.get(ENDPOINTS.ORDERS.ALL_ORDERS, { params: clean(params) });
  return response.data;
};

// GET /api/admin/orders/?status=Confirmed  (+ any extra filters)
export const getOrdersByStatus = async (status, extraParams = {}) => {
  const response = await api.get(ENDPOINTS.ORDERS.LIST, {
    params: clean({ status, ...extraParams }),
  });
  return response.data;
};

// GET /api/admin/orders/?store_id=2  (+ any extra filters)
export const getOrdersByStore = async (storeId, extraParams = {}) => {
  const response = await api.get(ENDPOINTS.ORDERS.LIST, {
    params: clean({ store_id: storeId, ...extraParams }),
  });
  return response.data;
};

// GET /api/admin/orders/12/
export const getOrderDetails = async (orderId) => {
  const response = await api.get(ENDPOINTS.ORDERS.DETAILS(orderId));
  return response.data;
};

// PATCH /api/admin/orders/12/status/
export const updateOrderStatus = async (orderId, payload) => {
  const response = await api.patch(ENDPOINTS.ORDERS.STATUS_UPDATE(orderId), payload);
  return response.data;
};

// GET /api/admin/orders/12/timeline/
export const getOrderTimeline = async (orderId) => {
  const response = await api.get(ENDPOINTS.ORDERS.TIMELINE(orderId));
  return response.data;
};

// GET /api/admin/orders/?period=7days  (+ any extra filters)
export const getOrdersLast7Days = async (extraParams = {}) => {
  const response = await api.get(ENDPOINTS.ORDERS.LIST, {
    params: clean({ period: "7days", ...extraParams }),
  });
  return response.data;
};

// GET /api/admin/orders/?period=this_month  (+ any extra filters)
export const getOrdersThisMonth = async (extraParams = {}) => {
  const response = await api.get(ENDPOINTS.ORDERS.LIST, {
    params: clean({ period: "this_month", ...extraParams }),
  });
  return response.data;
};

// GET /api/admin/orders/?date_from=2026-05-01&date_to=2026-05-31  (+ any extra filters)
export const getOrdersByDateRange = async (dateFrom, dateTo, extraParams = {}) => {
  const response = await api.get(ENDPOINTS.ORDERS.LIST, {
    params: clean({ date_from: dateFrom, date_to: dateTo, ...extraParams }),
  });
  return response.data;
};

// GET /api/admin/orders/56/invoice/
export const getOrderInvoice = async (orderId) => {
  const response = await api.get(ENDPOINTS.ORDERS.INVOICE(orderId));
  return response.data;
};

// POST /api/admin/orders/56/verify-payment/
export const verifyPayment = async (orderId, payload) => {
  const response = await api.post(ENDPOINTS.ORDERS.VERIFY_PAYMENT(orderId), payload);
  return response.data;
};