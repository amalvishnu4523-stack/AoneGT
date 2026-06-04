export const ENDPOINTS = {
  AUTH: {
    LOGIN: "api/admin/auth/login/", 
    VERIFY_OTP: "api/admin/auth/login/verify-otp/",
    LOGOUT: "api/admin/auth/logout/",
    
  },

    DASHBOARD: {
    SUMMARY: "api/admin/dashboard/summary/",
    CHARTS: (period = "30days") =>
      `api/admin/dashboard/charts/?period=${period}`,
  },



  ORDERS: {
    ALL_ORDERS: "/api/admin/orders/",
    DETAILS: (id) => `/api/admin/orders/${id}/`,
    STATUS_UPDATE: (id) => `/api/admin/orders/${id}/status/`,
    TIMELINE: (id) => `/api/admin/orders/${id}/timeline/`,
    INVOICE: (id) => `/api/admin/orders/${id}/invoice/`,
    VERIFY_PAYMENT: (id) => `/api/admin/orders/${id}/verify-payment/`,
    LIST:"/api/admin/orders/",
  },


} 