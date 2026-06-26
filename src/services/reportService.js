import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// Strip undefined / null / "" from query params
const clean = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );

// ── GET /api/admin/reports/cart-abandonment/
export const getCartAbandonmentReport = async (params = {}) => {
  const response = await api.get(ENDPOINTS.REPORTS.CART_ABANDONMENT, {
    params: clean(params),
  });
  return response.data;
};

// ── GET /api/admin/reports/refunds/
// ── GET /api/admin/reports/refunds/?status=completed&period=this_month
// ── GET /api/admin/reports/refunds/?store_name=Own Store
export const getRefundsReport = async ({ status = "", period = "", storeName = "", page = 1, pageSize = 20 } = {}) => {
  const response = await api.get(ENDPOINTS.REPORTS.REFUNDS, {
    params: clean({ status, period, store_name: storeName, page, page_size: pageSize }),
  });
  return response.data;
};

// ── GET /api/admin/reports/export/excel/?report=refunds&status=completed&period=this_month
export const exportReportExcel = async ({ report, status = "", period = "", storeId = "" } = {}) => {
  const response = await api.get(ENDPOINTS.REPORTS.EXPORT_EXCEL, {
    params: clean({ report, status, period, store_id: storeId }),
    responseType: "blob", // download file
  });
  return response.data;
};

// ── GET /api/admin/reports/export/pdf/?report=refunds
export const exportReportPdf = async ({ report, status = "", period = "", storeId = "" } = {}) => {
  const response = await api.get(ENDPOINTS.REPORTS.EXPORT_PDF, {
    params: clean({ report, status, period, store_id: storeId }),
    responseType: "blob", // download file
  });
  return response.data;
};

// ── Helper: trigger browser download from a blob response ────────────────────
export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement("a");
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
