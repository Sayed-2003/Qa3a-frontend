import api from './api'

export async function getMyAttendance() {
  const response = await api.get('/attendance/me')
  return response.data
}
