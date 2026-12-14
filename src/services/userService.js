import api from "./api"

async function getAllUsers() {
  const response = await api.get("/users")
  return response.data
}

async function updateUserRole(id, role) {
  const response = await api.put(`/users/${id}/role`, { role })
  return response.data
}

async function updateUserStatus(id, isActive) {
  const response = await api.put(`/users/${id}/status`, { isActive })
  return response.data
}

export {
  getAllUsers,
  updateUserRole,
  updateUserStatus,
}
