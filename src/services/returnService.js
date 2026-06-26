import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// Helper: strip undefined / null / "" so they don't appear in the query string
const clean = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );

// GET /api/admin/returns/?page=1&search=...&status=...&period=...
export const getAllReturns = async (params = {}) => {
  const response = await api.get(ENDPOINTS.RETURNS.LIST, { params: clean(params) });
  return response.data;
};

// GET /api/admin/returns/?status=pending (+ any extra filters)
export const getReturnsByStatus = async (status, extraParams = {}) => {
  const response = await api.get(ENDPOINTS.RETURNS.LIST, {
    params: clean({ status, ...extraParams }),
  });
  return response.data;
};

// GET /api/admin/returns/?search=yasmin (+ any extra filters)
export const searchReturns = async (search, extraParams = {}) => {
  const response = await api.get(ENDPOINTS.RETURNS.LIST, {
    params: clean({ search, ...extraParams }),
  });
  return response.data;
};

// GET /api/admin/returns/?period=7days (+ any extra filters)
export const getReturnsLast7Days = async (extraParams = {}) => {
  const response = await api.get(ENDPOINTS.RETURNS.LIST, {
    params: clean({ period: "7days", ...extraParams }),
  });
  return response.data;
};

// GET /api/admin/returns/?id=4
export const getReturnDetails = async (returnId) => {
  const response = await api.get(ENDPOINTS.RETURNS.DETAILS(returnId));
  return response.data;
};

// PATCH /api/admin/returns/approve/?id=6
export const approveReturn = async (returnId, payload = {}) => {
  const response = await api.patch(ENDPOINTS.RETURNS.APPROVE(returnId), payload);
  return response.data;
};

// PATCH /api/admin/returns/reject/?id=3
export const rejectReturn = async (returnId, payload = {}) => {
  const response = await api.patch(ENDPOINTS.RETURNS.REJECT(returnId), payload);
  return response.data;
};

// POST /api/admin/returns/refund/?id=4
export const processReturnRefund = async (returnId, payload = {}) => {
  const response = await api.post(ENDPOINTS.RETURNS.REFUND(returnId), payload);
  return response.data;
};

// GET /api/admin/returns/logs/?id=6
export const getReturnLogs = async (returnId) => {
  const response = await api.get(ENDPOINTS.RETURNS.LOGS(returnId));
  return response.data;
};

// Alias for backwards compatibility
export const getReturns = getAllReturns;
