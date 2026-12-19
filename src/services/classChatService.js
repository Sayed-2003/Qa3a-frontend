import { io } from "socket.io-client"
import api from "./api"

async function fetchClassChatHistory(bookingId, before) {
  const response = await api.get(`/chat/${bookingId}/messages`, { params: before ? { before } : {} })
  return response.data
}

function createClassChatSocket() {
  return io(import.meta.env.VITE_BACK_END_SERVER_URL, {
    autoConnect: false,
    auth: { token: localStorage.getItem("token") },
    reconnectionAttempts: 3,
    timeout: 5000,
  })
}

export { createClassChatSocket, fetchClassChatHistory }
