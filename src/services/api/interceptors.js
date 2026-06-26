import api from "./axios";
import { refreshToken } from "./refreshToken";

// ── Track refresh state to prevent multiple simultaneous refresh calls ─────────
let isRefreshing = false;
let failedQueue = []; // requests that came in while refresh was in progress

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  failedQueue = [];
};

// ── Request interceptor: attach access token to every outgoing request ─────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: handle 401 → refresh token → retry original request ──
api.interceptors.response.use(
  (response) => response, // pass through all successful responses unchanged

  async (error) => {
    const originalRequest = error.config;

    // Only intercept 401 errors. Ignore if:
    // - it's a refresh call itself (prevent infinite loop)
    // - it's the login endpoint (bad credentials, not expired token)
    // - we already retried this request once
    const isRefreshCall = originalRequest.url?.includes("/auth/refresh/");
    const isLoginCall = originalRequest.url?.includes("/auth/login/");
    const alreadyRetried = originalRequest._retry;

    if (
      error.response?.status === 401 &&
      !isRefreshCall &&
      !isLoginCall &&
      !alreadyRetried
    ) {
      // Mark so we don't retry infinitely
      originalRequest._retry = true;

      if (isRefreshing) {
        // Another request is already refreshing — queue this one until done
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((newToken) => {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      isRefreshing = true;

      try {
        console.log("[Auth] Access token expired — refreshing...");
        const data = await refreshToken();

        const newAccessToken = data.access;
        localStorage.setItem("accessToken", newAccessToken);
        api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;

        console.log("[Auth] Token refreshed successfully ✅");

        // Unblock all queued requests with the new token
        processQueue(null, newAccessToken);

        // Retry the original failed request with the new token
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);

      } catch (refreshError) {
        console.error("[Auth] Token refresh failed — logging out ❌", refreshError);

        // Refresh also failed → clear session and redirect to login
        processQueue(refreshError, null);
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");

        // Hard redirect to login (works outside React context too)
        window.location.href = "/login";

        return Promise.reject(refreshError);

      } finally {
        isRefreshing = false;
      }
    }

    // For all other errors (403, 404, 500, etc.) — pass through unchanged
    return Promise.reject(error);
  }
);

export default api;