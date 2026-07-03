export const ENDPOINTS = {

  AUTH: {
    LOGIN: "api/admin/auth/login/",
    ME: "/api/admin/auth/me/",
    VERIFY_OTP: "api/admin/auth/login/verify-otp/",
    LOGOUT: "api/admin/auth/logout/",
  },

  DASHBOARD: {
    SUMMARY: "api/admin/dashboard/summary/",
    CHARTS: (period = "30days") => `api/admin/dashboard/charts/?period=${period}`,
  },

  ORDERS: {
    LIST: "/api/admin/orders/",
    ALL_ORDERS: "/api/admin/orders/",
    DETAILS: (id) => `/api/admin/orders/?id=${id}`,
    STATUS_UPDATE: (id) => `/api/admin/orders/status/?id=${id}`,
    TIMELINE: (id) => `/api/admin/orders/timeline/?id=${id}`,
    VERIFY_PAYMENT: (id) => `/api/admin/orders/verify-payment/?id=${id}`,
    PAY_ON_DELIVERY: ({ paymentMethod = '', search = '', page = 1, pageSize = 20 } = {}) => {
      const pm = paymentMethod ? `&payment_method=${paymentMethod}` : '';
      const s = search ? `&search=${encodeURIComponent(search)}` : '';
      return `api/admin/orders/pay-on-delivery/?page=${page}&page_size=${pageSize}${pm}${s}`;
    },
    COLLECT_COD: (id) => `api/admin/orders/collect-cod/?id=${id}`,
  },

  CUSTOMERS: {
    LIST: "/api/admin/customers/",
    DETAILS: (id) => `/api/admin/customers/?id=${id}`,
    STATUS_UPDATE: (id) => `/api/admin/customers/status/?id=${id}`,
    ORDERS: (id) => `/api/admin/customers/orders/?id=${id}`,
    SUPER_COINS: (id) => `/api/admin/customers/super-coins/?id=${id}`,
  },

  RETURNS: {
    LIST: "/api/admin/returns/",
    DETAILS: (id) => `/api/admin/returns/?id=${id}`,
    APPROVE: (id) => `/api/admin/returns/approve/?id=${id}`,
    REJECT: (id) => `/api/admin/returns/reject/?id=${id}`,
    REFUND: (id) => `/api/admin/returns/refund/?id=${id}`,
    LOGS: (id) => `/api/admin/returns/logs/?id=${id}`,
  },

  STORES: {
    LIST: ({ search = '', is_active = '', page = 1, pageSize = 10 } = {}) =>
      `/api/admin/stores/?search=${encodeURIComponent(search)}&is_active=${is_active}&page=${page}&page_size=${pageSize}`,
    DETAILS: (id) => `/api/admin/stores/${id}/`,
    VISIBILITY: (id) => `/api/admin/stores/visibility/?store_id=${id}`,
    REORDER: "/api/admin/stores/reorder/",
  },

  BANNERS: {
    LIST: ({ search = '', is_active = '', page = 1, pageSize = 10 } = {}) =>
      `/api/admin/banners/?search=${encodeURIComponent(search)}&is_active=${is_active}&page=${page}&page_size=${pageSize}`,
    CREATE: "/api/admin/banners/",
    DETAILS: (id) => `/api/admin/banners/${id}/`,
    REORDER: "/api/admin/banners/reorder/",
  },

  FAQS: {
    LIST: ({ search = '', page = 1, pageSize = 10 } = {}) =>
      `/api/admin/cms/faqs/?search=${encodeURIComponent(search)}&page=${page}&page_size=${pageSize}`,
    CREATE: "/api/admin/cms/faqs/",
    DETAILS: (id) => `/api/admin/cms/faqs/?id=${id}`,
  },

  PAGES: {
    LIST: ({ search = '', page = 1, pageSize = 10 } = {}) =>
      `/api/admin/cms/pages/?search=${encodeURIComponent(search)}&page=${page}&page_size=${pageSize}`,
    CREATE: "/api/admin/cms/pages/",
    DETAILS: (id) => `/api/admin/cms/pages/?id=${id}`,
  },

  USERS: {
    LIST: "/api/admin/users/",
    CREATE: "/api/admin/users/",
    DETAILS: (id) => `/api/admin/users/${id}/`,
    UPDATE: (id) => `/api/admin/users/${id}/`,
    DEACTIVATE: (id) => `/api/admin/users/deactivate/?id=${id}`,
    REACTIVATE: (id) => `/api/admin/users/reactivate/?id=${id}`,
  },

  ROLES: {
    LIST: "api/admin/roles/",
    PERMISSIONS: "api/admin/roles/permissions/",
    DETAILS: (id) => `/api/admin/roles/detail/?id=${id}`,
  },

  TRANSACTIONS: {
    // GET  /api/admin/transactions/                           — all transactions
    // GET  /api/admin/transactions/?kind=gateway_payment      — by kind
    // GET  /api/admin/transactions/?kind=paylink_payment
    // GET  /api/admin/transactions/?kind=return_refund
    // GET  /api/admin/transactions/?direction=credit          — by direction
    // GET  /api/admin/transactions/?kind=gateway_payment&period=7days
    // GET  /api/admin/transactions/?id=2                      — single detail
    LIST: "/api/admin/transactions/",
    DETAILS: (id) => `/api/admin/transactions/?id=${id}`,
  },

  DELIVERY_ZONES: {
    // GET    /api/admin/delivery-zones/             — list all zones
    // POST   /api/admin/delivery-zones/             — create a zone
    // PATCH  /api/admin/delivery-zones/?id=1        — update a zone
    // DELETE /api/admin/delivery-zones/?id=2        — delete a zone
    // PATCH  /api/admin/delivery-zones/toggle/?id=1 — toggle active/inactive
    LIST: "/api/admin/delivery-zones/",
    CREATE: "/api/admin/delivery-zones/",
    UPDATE: (id) => `/api/admin/delivery-zones/?id=${id}`,
    DELETE: (id) => `/api/admin/delivery-zones/?id=${id}`,
    TOGGLE: (id) => `/api/admin/delivery-zones/toggle/?id=${id}`,
  },

  REPORTS: {
    // GET /api/admin/reports/cart-abandonment/
    CART_ABANDONMENT: "/api/admin/reports/cart-abandonment/",
    // GET /api/admin/reports/refunds/
    // GET /api/admin/reports/refunds/?status=completed&period=this_month
    // GET /api/admin/reports/refunds/?store_name=Own Store
    REFUNDS: "/api/admin/reports/refunds/",
    EXPORT_EXCEL: "/api/admin/reports/export/excel/",
    EXPORT_PDF: "/api/admin/reports/export/pdf/",
  },

  SUPER_COINS: {
    // GET  /api/admin/super-coins/summary/          — overall coins summary stats
    SUMMARY: "api/admin/super-coins/summary/",
    // GET  /api/admin/super-coins/customers/?id=8   — single customer coin detail
    CUSTOMER: (id) => `api/admin/super-coins/customers/?id=${id}`,
    // GET  /api/admin/super-coins/settings/         — coin configuration/settings
    // PATCH/PUT /api/admin/super-coins/settings/    — update settings 
    SETTINGS: "api/admin/super-coins/settings/",
  },

  ZOHO_BOOKS: {
    WITH_BOOKS_CONFIG: "/api/admin/stores/with-books-config/",
    WITHOUT_BOOKS_CONFIG: "/api/admin/stores/without-books-config/",
    CONFIG: "/api/admin/zoho-books-config/",
    CONFIG_BY_STORE: (storeId) => `/api/admin/zoho-books-config/?store_id=${storeId}`,
  },

};
