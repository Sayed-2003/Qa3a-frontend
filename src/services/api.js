import axios from "axios";
import { getUserFromToken, logout } from "./authService"

const api = axios.create({
  baseURL:import.meta.env.VITE_BACK_END_SERVER_URL ,
});

function endSession() {
  logout()
  window.location.assign("/sign-in")
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    if (!getUserFromToken()) {
      endSession()
      return Promise.reject(new Error("Session expired"))
    }
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      endSession()
    }
    return Promise.reject(error)
  }
)

export default api;