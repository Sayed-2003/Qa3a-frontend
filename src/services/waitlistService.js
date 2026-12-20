import api from "./api"

async function createNewWaitlistEntry(formData) {
  const response = await api.post("/waitlist", formData)
  return response.data
}

async function fetchMyWaitlist() {
  const response = await api.get("/waitlist/me")
  return response.data
}

async function leaveWaitlist(id) {
  const response = await api.delete(`/waitlist/${id}`)
  return response.data
}

export { createNewWaitlistEntry, fetchMyWaitlist, leaveWaitlist }
