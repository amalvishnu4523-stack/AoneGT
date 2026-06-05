import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";

// GET /api/dashboard/charts/?period=30days
export const getDashboardCharts = async (period = "30days") => {
  const response = await api.get(ENDPOINTS.DASHBOARD.CHARTS(period));
  return response.data;
};