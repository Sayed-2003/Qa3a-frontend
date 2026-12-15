import api from "./api"

async function getMyUpcomingBookings() {
  const response = await api.get("/bookings/me", { params: { type: "upcoming" } })
  return response.data
}

async function checkIn(bookingId) {
  const response = await api.post("/attendance/check-in", { booking: bookingId })
  return response.data
}

async function getMyAttendance() {
  const response = await api.get("/attendance/me")
  return response.data
}

async function getAttendance(params) {
  const response = await api.get("/attendance", { params })
  return response.data
}

async function updateAttendance(id, data) {
  const response = await api.put(`/attendance/${id}`, data)
  return response.data
}

async function deleteAttendance(id) {
  const response = await api.delete(`/attendance/${id}`)
  return response.data
}

async function fetchClassroomQrCode(classroomId) {
  const response = await api.get(`/attendance/qr-code/${classroomId}`)
  return response.data
}

async function regenerateClassroomQrCode(classroomId) {
  const response = await api.put(`/attendance/qr-code/${classroomId}`)
  return response.data
}

async function createQrCheckIn(checkInBody) {
  const response = await api.post('/attendance/qr-check-in', checkInBody)
  return response.data
}

export {
  getMyUpcomingBookings,
  checkIn,
  getMyAttendance,
  getAttendance,
  updateAttendance,
  deleteAttendance,
  fetchClassroomQrCode,
  regenerateClassroomQrCode,
  createQrCheckIn,
}
