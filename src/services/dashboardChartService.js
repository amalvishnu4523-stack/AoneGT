// import api from "./api/interceptors";
// import { ENDPOINTS } from "./api/endpoints";

// export const getDashboardCharts = async (period = "30days") => {
//   const response = await api.get(
//     ENDPOINTS.DASHBOARD.CHARTS(period)
//   );
//   return response.data;
// };


// services/dashboardService.js

import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

export const getDashboardCharts = async (period = "30days") => {
  const response = await api.get(
    ENDPOINTS.DASHBOARD.CHARTS(period)
  );

  return response.data;
};