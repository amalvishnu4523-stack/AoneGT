import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";
import socketService from "./socketService/socketService";


// login function to authenticate user and get tokens
export const login = async (data) => {
  const response = await api.post(
    ENDPOINTS.AUTH.LOGIN,
    data
  );

  return response.data;
};


// Fetch the currently authenticated user's details and permissions
export const fetchMe = async () => {
  const response = await api.get(ENDPOINTS.AUTH.ME);
  return response.data;
};

// OTP verification function to complete login process

export const verifyOtp = async (data) => {
  const response = await api.post(
    ENDPOINTS.AUTH.VERIFY_OTP,
    data
  );

  return response.data;
};

// logout function to clear tokens and invalidate session
export const logout = async () => {
  const response = await api.post(
    ENDPOINTS.AUTH.LOGOUT
  );

  // Clear tokens from localStorage
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");

  // Disconnect socket when logged out
  socketService.disconnect();

  return response.data;
};