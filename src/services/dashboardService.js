import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";
export const getDashboardSummary = async () => {
  const response = await api.get(
    ENDPOINTS.DASHBOARD.SUMMARY
  );

  return response.data;
};


