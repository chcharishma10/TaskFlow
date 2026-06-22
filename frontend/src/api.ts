import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("taskflow_access");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const refreshToken = localStorage.getItem("taskflow_refresh");
    if (error.response?.status === 401 && refreshToken && !original._retry) {
      original._retry = true;
      try {
        const { data } = await axios.post(`${API_URL}/auth/refresh`, {
          refresh_token: refreshToken
        });
        saveSession(data);
        original.headers.Authorization = `Bearer ${data.access_token}`;
        return api(original);
      } catch {
        clearSession();
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export function saveSession(data: any) {
  localStorage.setItem("taskflow_access", data.access_token);
  localStorage.setItem("taskflow_refresh", data.refresh_token);
  localStorage.setItem("taskflow_user", JSON.stringify(data.user));
}

export function clearSession() {
  localStorage.removeItem("taskflow_access");
  localStorage.removeItem("taskflow_refresh");
  localStorage.removeItem("taskflow_user");
}

export function getUser() {
  const raw = localStorage.getItem("taskflow_user");
  return raw ? JSON.parse(raw) : null;
}

export function message(error: any) {
  return error.response?.data?.detail || "Something went wrong. Please try again.";
}
