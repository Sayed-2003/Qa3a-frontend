import api from "./api"

export async function getMyClasses() {
  const response = await api.get("/classes")
  return response.data
}

export async function createClass(data) {
  const response = await api.post("/classes", data)
  return response.data
}

export async function updateClass(id, data) {
  const response = await api.put(`/classes/${id}`, data)
  return response.data
}

export async function deleteClass(id) {
  const response = await api.delete(`/classes/${id}`)
  return response.data
}

export async function getTeachingDirectory() {
  const response = await api.get("/classes/records/directory")
  return response.data
}
