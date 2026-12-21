import api from "./api";

async function getClassrooms(params) {
  const response = await api.get("/classrooms", { params });
  return response.data;
}

async function getClassroom(id) {
  const response = await api.get(`/classrooms/${id}`);
  return response.data;
}

async function getAvailability(id, date) {
  const response = await api.get(`/classrooms/${id}/availability`, {
    params: { date },
  });
  return response.data;
}

async function createClassroom(formData) {
  const response = await api.post("/classrooms", formData);
  return response.data;
}

async function updateClassroom(id, formData) {
  const response = await api.put(`/classrooms/${id}`, formData);
  return response.data;
}

// status is "maintenance" or "active"
async function setClassroomStatus(id, status) {
  const response = await api.put(`/classrooms/${id}/maintenance`, { status });
  return response.data;
}

async function deleteClassroom(id) {
  const response = await api.delete(`/classrooms/${id}`)
  return response.data
}

async function uploadClassroomImage(file, onProgress) {
  const data = new FormData()
  data.append("image", file)
  const response = await api.post("/uploads/classroom-image", data, {
    onUploadProgress: (event) => {
      if (!event.total || !onProgress) return
      onProgress(Math.round((event.loaded / event.total) * 100))
    },
  })
  return response.data
}

export {
  deleteClassroom,
  getClassrooms,
  getClassroom,
  getAvailability,
  createClassroom,
  updateClassroom,
  setClassroomStatus,
  uploadClassroomImage,
};
