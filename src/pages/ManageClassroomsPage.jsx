import Loading from "../components/Loading"
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router"
import toast from "react-hot-toast";
import {
  createClassroom,
  deleteClassroom,
  getClassrooms,
  setClassroomStatus,
  updateClassroom,
  uploadClassroomImage,
} from "../services/classroomService";
import { EQUIPMENT } from "../utils/equipment";

const emptyEquipment = Object.fromEntries(EQUIPMENT.map(({ key }) => [key, false]));

const emptyForm = {
  name: "",
  building: "",
  floor: "",
  capacity: "",
  image: "",
  description: "",
  equipment: emptyEquipment,
};

function getErrorMessage(err, fallback) {
  const data = err?.response?.data;
  if (data?.error) return `${data.message || fallback}: ${data.error}`;
  return data?.message || fallback;
}

function ManageClassroomsPage() {
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const imageInputRef = useRef(null);

  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  useEffect(() => {
    async function loadClassrooms() {
      try {
        setClassrooms(await getClassrooms());
      } catch (err) {
        setError(getErrorMessage(err, "Unable to load classrooms."));
      } finally {
        setLoading(false);
      }
    }

    loadClassrooms();
  }, []);

  function handleChange(event) {
    setError("");
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function handleEquipmentChange(event) {
    setForm({
      ...form,
      equipment: { ...form.equipment, [event.target.name]: event.target.checked },
    });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview("");
    setUploadProgress(0);
    if (imageInputRef.current) imageInputRef.current.value = "";
  }

  function startEdit(room) {
    setError("");
    setEditingId(room._id);
    setForm({
      name: room.name,
      building: room.building,
      floor: room.floor === undefined ? "" : String(room.floor),
      capacity: String(room.capacity),
      image: room.image || "",
      description: room.description || "",
      equipment: { ...emptyEquipment, ...room.equipment },
    });
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview("");
    setUploadProgress(0);
    if (imageInputRef.current) imageInputRef.current.value = "";
  }

  function handleImageFileChange(event) {
    const file = event.target.files?.[0] || null;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : "");
    setUploadProgress(0);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    const payload = {
      name: form.name,
      building: form.building,
      capacity: Number(form.capacity),
      description: form.description,
      equipment: form.equipment,
    };
    if (form.floor !== "") payload.floor = Number(form.floor);

    try {
      payload.image = imageFile
        ? (await uploadClassroomImage(imageFile, setUploadProgress)).url
        : form.image.trim();
      if (editingId) {
        const updated = await updateClassroom(editingId, payload);
        setClassrooms(classrooms.map((room) => (room._id === editingId ? updated : room)));
        toast.success(`${updated.name} updated.`);
      } else {
        const created = await createClassroom(payload);
        setClassrooms([...classrooms, created]);
        toast.success(`${created.name} added.`);
      }
      resetForm();
    } catch (err) {
      const message = getErrorMessage(err, "Unable to save the classroom.");
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleMaintenance(room) {
    setError("");
    const nextStatus = room.status === "maintenance" ? "active" : "maintenance";

    try {
      const updated = await setClassroomStatus(room._id, nextStatus);
      setClassrooms(classrooms.map((item) => (item._id === room._id ? updated : item)));
      toast.success(`${updated.name} is now ${updated.status}.`);
    } catch (err) {
      const message = getErrorMessage(err, "Unable to change the classroom status.");
      setError(message);
      toast.error(message);
    }
  }

  async function handleDelete(room) {
    if (!window.confirm(`Delete ${room.name}? This cannot be undone.`)) return
    setError("")

    try {
      await deleteClassroom(room._id)
      setClassrooms(classrooms.filter((item) => item._id !== room._id))
      if (editingId === room._id) resetForm()
      toast.success(`${room.name} deleted.`)
    } catch (err) {
      const message = getErrorMessage(err, "Unable to delete the classroom.")
      setError(message)
      toast.error(message)
    }
  }

  return (
    <main>
      <h1>Manage Classrooms</h1>

      <h2>{editingId ? "Edit classroom" : "Add classroom"}</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="name">Name:</label>
          <input
            type="text"
            id="name"
            name="name"
            value={form.name}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="building">Building:</label>
          <input
            type="text"
            id="building"
            name="building"
            value={form.building}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="floor">Floor:</label>
          <input
            type="number"
            id="floor"
            name="floor"
            value={form.floor}
            onChange={handleChange}
          />
        </div>
        <div>
          <label htmlFor="capacity">Capacity:</label>
          <input
            type="number"
            min="1"
            id="capacity"
            name="capacity"
            value={form.capacity}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label htmlFor="image-file">Classroom image:</label>
          {(imagePreview || form.image) && (
            <img
              src={imagePreview || form.image}
              alt={imagePreview ? "Selected classroom" : "Current classroom"}
              style={{ width: "100%", maxWidth: "220px", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: "10px" }}
            />
          )}
          <input
            ref={imageInputRef}
            type="file"
            id="image-file"
            accept="image/jpeg,image/png,image/webp"
            disabled={saving}
            onChange={handleImageFileChange}
          />
          {imageFile && <small>{imageFile.name} will be used when saved.</small>}
          {saving && imageFile && <small>Uploading image: {uploadProgress}%</small>}
        </div>
        <div>
          <label htmlFor="description">Description:</label>
          <textarea
            id="description"
            name="description"
            value={form.description}
            onChange={handleChange}
          />
        </div>
        <fieldset>
          <legend>Equipment</legend>
          {EQUIPMENT.map(({ key, label }) => (
            <label key={key}>
              <input
                type="checkbox"
                name={key}
                checked={Boolean(form.equipment[key])}
                onChange={handleEquipmentChange}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <div>
          <button disabled={saving}>
            {saving ? "Saving..." : editingId ? "Save changes" : "Add classroom"}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm}>
              Cancel edit
            </button>
          )}
        </div>
      </form>

      {error && <p className="error">{error}</p>}

      <h2>All classrooms</h2>
      {loading && <Loading />}
      {!loading && classrooms.length === 0 && <p>No classrooms yet.</p>}
      {classrooms.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Building</th>
              <th>Floor</th>
              <th>Capacity</th>
              <th>Equipment</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {classrooms.map((room) => (
              <tr key={room._id}>
                <td>{room.name}</td>
                <td>{room.building}</td>
                <td>{room.floor ?? "-"}</td>
                <td>{room.capacity}</td>
                <td>
                  {EQUIPMENT.filter(({ key }) => room.equipment?.[key])
                    .map(({ label }) => label)
                    .join(", ") || "None"}
                </td>
                <td><span className={`badge badge--${room.status}`}>{room.status}</span></td>
                <td>
                  <button type="button" onClick={() => startEdit(room)}>
                    Edit
                  </button>
                  <button type="button" onClick={() => handleToggleMaintenance(room)}>
                    {room.status === "maintenance" ? "Set active" : "Set maintenance"}
                  </button>
                  <Link to={`/admin/classrooms/${room._id}/qr`}>QR code</Link>
                  <button type="button" className="btn-danger" onClick={() => handleDelete(room)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

export default ManageClassroomsPage;
