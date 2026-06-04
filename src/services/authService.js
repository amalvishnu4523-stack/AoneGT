import api from "./api/interceptors";
import { ENDPOINTS } from "./api/endpoints";



// login function to authenticate user and get tokens
export const login = async (data) => {
  const response = await api.post(
    ENDPOINTS.AUTH.LOGIN,
    data
  );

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

  return response.data;
};