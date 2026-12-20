import api from "./api";

async function createBooking(formData) {
  const response = await api.post("/bookings", formData);
  return response.data;
}

async function getMyBookings(type) {
  const response = await api.get("/bookings/me", {
    params: type ? { type } : undefined,
  });
  return response.data;
}

async function getAllBookings(status) {
  const response = await api.get("/bookings", {
    params: status ? { status } : undefined,
  });
  return response.data;
}

async function approveBooking(id, adminNote) {
  const response = await api.put(`/bookings/${id}/approve`, { adminNote });
  return response.data;
}

async function rejectBooking(id, adminNote) {
  const response = await api.put(`/bookings/${id}/reject`, { adminNote });
  return response.data;
}

async function approveSeries(seriesId, adminNote) {
  const response = await api.put(`/bookings/series/${seriesId}/approve`, { adminNote })
  return response.data
}

async function cancelSeries(seriesId) {
  const response = await api.put(`/bookings/series/${seriesId}/cancel`)
  return response.data
}

async function cancelBooking(id) {
  const response = await api.put(`/bookings/${id}/cancel`);
  return response.data;
}

export {
  createBooking,
  getMyBookings,
  getAllBookings,
  approveBooking,
  rejectBooking,
  cancelBooking,
  approveSeries,
  cancelSeries,
};
