import axios from "axios";

const normalizedBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

let authTokenGetter = null;

export const setAuthTokenGetter = (getter) => {
  authTokenGetter = getter;
};

const axiosInstance = axios.create({
  baseURL: normalizedBaseUrl,
  withCredentials: true, // sends cookies on same-site requests (e.g. localhost)
});

// Attach Clerk session JWT for cross-origin production deployments (e.g. Vercel -> Render)
axiosInstance.interceptors.request.use(async (config) => {
  if (authTokenGetter) {
    try {
      const token = await authTokenGetter();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error("Failed to attach auth token:", error);
    }
  }
  return config;
});

export default axiosInstance;
