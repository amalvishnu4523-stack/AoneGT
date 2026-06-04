import api from "./axios";

export const refreshToken = async () => {
  const refreshToken =
    localStorage.getItem("refreshToken");

  const response = await api.post(
    "/admin/auth/refresh/",
    {
      refresh: refreshToken,
    }
  );

  return response.data;
};