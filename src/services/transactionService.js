import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

const clean = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
  );

// GET /api/admin/transactions/                           — all transactions
// GET /api/admin/transactions/?kind=gateway_payment      — filter by kind
// GET /api/admin/transactions/?direction=credit          — filter by direction
// GET /api/admin/transactions/?kind=gateway_payment&period=7days
export const getTransactions = async ({
  kind      = "",
  direction = "",
  period    = "",
  page      = 1,
  pageSize  = 20,
} = {}) => {
  const response = await api.get(ENDPOINTS.TRANSACTIONS.LIST, {
    params: clean({ kind, direction, period, page, page_size: pageSize }),
  });
  return response.data;
};

// Convenience wrappers
// GET /api/admin/transactions/?kind=gateway_payment
export const getGatewayPayments   = (extra = {}) => getTransactions({ kind: "gateway_payment",  ...extra });
// GET /api/admin/transactions/?kind=paylink_payment
export const getPaylinkPayments   = (extra = {}) => getTransactions({ kind: "paylink_payment",  ...extra });
// GET /api/admin/transactions/?kind=return_refund
export const getReturnRefunds     = (extra = {}) => getTransactions({ kind: "return_refund",    ...extra });
// GET /api/admin/transactions/?direction=credit
export const getCreditTransactions = (extra = {}) => getTransactions({ direction: "credit",     ...extra });

// GET /api/admin/transactions/?id=2
export const getTransactionDetails = async (transactionId) => {
  const response = await api.get(ENDPOINTS.TRANSACTIONS.DETAILS(transactionId));
  return response.data;
};
