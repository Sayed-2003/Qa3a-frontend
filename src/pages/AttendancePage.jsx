import { loadPageData } from "../utils/requestControl"
import Loading from "../components/Loading"
import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { deleteAttendance, getAttendance, updateAttendance } from "../services/attendanceService"
import { getClassrooms } from "../services/classroomService"

const STATUSES = ["present", "late", "absent"]

function getErrorMessage(err, fallback) {
  return err?.response?.data?.message || fallback
}

function formatDate(value) {
  return value ? value.slice(0, 10) : "-"
}

function formatTime(value) {
  return value ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-"
}

function AttendanceRow({ record, isAdmin, onUpdate, onDelete }) {
  const [notes, setNotes] = useState(record.notes || "")
  const [saving, setSaving] = useState(false)

  async function save(data) {
    setSaving(true)
    await onUpdate(record._id, data)
    setSaving(false)
  }

  const person = record.student || record.user

  return (
    <tr>
      <td>{formatDate(record.date)}</td>
      <td>{person?.username || "-"}</td>
      <td>{record.classroom?.name || "-"}</td>
      <td>{record.booking ? `${record.booking.startTime} - ${record.booking.endTime}` : "-"}</td>
      <td>
        <select
          aria-label={`Status for ${person?.username || "record"}`}
          value={record.status}
          disabled={saving}
          onChange={(event) => save({ status: event.target.value })}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </td>
      <td>{formatTime(record.checkInTime)} ({record.method})</td>
      <td>
        <input
          type="text"
          aria-label={`Notes for ${person?.username || "record"}`}
          maxLength={200}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        <button type="button" disabled={saving} onClick={() => save({ notes })}>
          Save
        </button>
      </td>
      <td>{record.markedBy?.username || "-"}</td>
      {isAdmin && (
        <td>
          <button type="button" className="btn-danger" disabled={saving} onClick={() => onDelete(record)}>
            Delete
          </button>
        </td>
      )}
    </tr>
  )
}

function AttendancePage({ user }) {
  const [records, setRecords] = useState([])
  const [classrooms, setClassrooms] = useState([])
  const [filters, setFilters] = useState({ classroom: "", date: "", status: "" })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const isAdmin = user.role === "admin"

  const [roomError, setRoomError] = useState("")

  useEffect(() => {
    return loadPageData(getClassrooms, {
      onData: setClassrooms,
      setError: setRoomError,
      fallback: "Unable to load classrooms.",
    })
  }, [])

  useEffect(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
    return loadPageData(() => getAttendance(params), {
      onData: setRecords,
      setError,
      setLoading,
      fallback: "Unable to load attendance.",
    })
  }, [filters])

  function handleFilterChange(event) {
    setError("")
    setLoading(true)
    setFilters({ ...filters, [event.target.name]: event.target.value })
  }

  async function handleUpdate(id, data) {
    setError("")
    try {
      const updated = await updateAttendance(id, data)
      setRecords((current) => current.map((record) => (record._id === id ? updated : record)))
      toast.success(data.status ? "Attendance status updated." : "Attendance notes saved.")
    } catch (err) {
      const message = getErrorMessage(err, "Unable to update the attendance.")
      setError(message)
      toast.error(message)
    }
  }

  async function handleDelete(record) {
    const person = record.student || record.user
    if (!window.confirm(`Delete the attendance of ${person?.username || "this user"}?`)) return

    setError("")
    try {
      await deleteAttendance(record._id)
      setRecords((current) => current.filter((item) => item._id !== record._id))
      toast.success("Attendance record deleted.")
    } catch (err) {
      const message = getErrorMessage(err, "Unable to delete the attendance.")
      setError(message)
      toast.error(message)
    }
  }

  return (
    <main>
      <h1>Attendance</h1>

      <div className="toolbar">
        <label htmlFor="classroom">Classroom:</label>
        <select id="classroom" name="classroom" value={filters.classroom} onChange={handleFilterChange}>
          <option value="">All</option>
          {classrooms.map((room) => (
            <option key={room._id} value={room._id}>{room.name}</option>
          ))}
        </select>
        <label htmlFor="date">Date:</label>
        <input type="date" id="date" name="date" value={filters.date} onChange={handleFilterChange} />
        <label htmlFor="status">Status:</label>
        <select id="status" name="status" value={filters.status} onChange={handleFilterChange}>
          <option value="">All</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </div>

      {(error || roomError) && <p className="error">{error || roomError}</p>}

      {loading && <Loading />}
      {!loading && records.length === 0 && <p>No attendance records found.</p>}
      {!loading && records.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Student</th>
              <th>Classroom</th>
              <th>Time</th>
              <th>Status</th>
              <th>Checked in</th>
              <th>Notes</th>
              <th>Marked by</th>
              {isAdmin && <th>Delete</th>}
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <AttendanceRow
                key={record._id}
                record={record}
                isAdmin={isAdmin}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}

export default AttendancePage
