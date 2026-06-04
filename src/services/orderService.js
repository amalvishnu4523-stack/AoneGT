import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// GET /api/admin/orders/
export const getAllOrders = async () => {
  const response = await api.get(
    ENDPOINTS.ORDERS.ALL_ORDERS
  );

  return response.data; 
};

// GET /api/admin/orders/?status=Confirmed
export const getOrdersByStatus = async (status) => {
  const response = await api.get(ENDPOINTS.ORDERS.LIST, {
    params: { status },
  });
  return response.data; 
};

// GET /api/admin/orders/?store_id=2
export const getOrdersByStore = async (storeId) => {
  const response = await api.get(ENDPOINTS.ORDERS.LIST, {
    params: { store_id: storeId },
  });
  return response.data;
};

// GET /api/admin/orders/12/
export const getOrderDetails = async (orderId) => {
  const response = await api.get(
    ENDPOINTS.ORDERS.DETAILS(orderId)
  );
  return response.data;
};

// PATCH /api/admin/orders/12/status/
export const updateOrderStatus = async (orderId, payload) => {
  const response = await api.patch(
    ENDPOINTS.ORDERS.STATUS_UPDATE(orderId),
    payload
  );
  return response.data;
};

// GET /api/admin/orders/12/timeline/
export const getOrderTimeline = async (orderId) => {
  const response = await api.get(
    ENDPOINTS.ORDERS.TIMELINE(orderId)
  );
  return response.data;
};

// GET /api/admin/orders/?period=7days
export const getOrdersLast7Days = async () => {
  const response = await api.get(ENDPOINTS.ORDERS.LIST, {
    params: { period: "7days" },
  });
  return response.data;
};

// GET /api/admin/orders/?period=this_month
export const getOrdersThisMonth = async () => {
  const response = await api.get(ENDPOINTS.ORDERS.LIST, {
    params: { period: "this_month" },
  });
  return response.data;
};

// GET /api/admin/orders/?date_from=2026-05-01&date_to=2026-05-31
export const getOrdersByDateRange = async (
  dateFrom,
  dateTo
) => {
  const response = await api.get(ENDPOINTS.ORDERS.LIST, {
    params: {
      date_from: dateFrom,
      date_to: dateTo,
    },
  });

  return response.data;
};

// GET /api/admin/orders/56/invoice/
export const getOrderInvoice = async (orderId) => { 
  const response = await api.get(
    ENDPOINTS.ORDERS.INVOICE(orderId)
  );

  return response.data;
};

// POST /api/admin/orders/56/verify-payment/
export const verifyPayment = async (
  orderId,
  payload
) => {
  const response = await api.post(
    ENDPOINTS.ORDERS.VERIFY_PAYMENT(orderId),
    payload
  );

  return response.data;
};