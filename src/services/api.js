import axios from "axios";
import { getUserFromToken, logout } from "./authService"
import { createReadPool, retryTime } from "../utils/requestControl.js"

const api = axios.create({
  baseURL: import.meta.env.VITE_BACK_END_SERVER_URL,
})

const reads = createReadPool(api, () => localStorage.getItem("token"))
let pausedUntil = 0

function rateLimitError() {
  const time = new Date(pausedUntil).toLocaleTimeString()
  const message = `Request limit reached. Try again after ${time}.`
  const error = new Error(message)
  error.retryAt = pausedUntil
  error.response = { status: 429, data: { message } }
  return error
}

function endSession() {
  logout()
  window.location.assign("/sign-in")
}

api.interceptors.request.use((config) => {
  if (Date.now() < pausedUntil) return Promise.reject(rateLimitError())
  if (config.method !== "get") reads.clear()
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
    // Failed sign-ins have a separate budget from normal API traffic.
    const loginLimit = error.config?.url === "/auth/sign-in" &&
      error.response?.data?.message !== "Too many requests. Please try again later."
    if (error.response?.status === 429 && !error.retryAt && !loginLimit) {
      pausedUntil = Math.max(pausedUntil, retryTime(error.response.headers))
      return Promise.reject(rateLimitError())
    }
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      endSession()
    }
    return Promise.reject(error)
  }
)

export default {
  get: reads.get,
  post: api.post,
  put: api.put,
  patch: api.patch,
  delete: api.delete,
}