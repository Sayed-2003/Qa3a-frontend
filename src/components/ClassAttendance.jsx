import { useState } from "react"
import api from "../services/api"

export default function ClassAttendance({ course }) {
  const [date, setDate] = useState("")
  const [statuses, setStatuses] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState("")
  const path = "/classes/" + course._id + "/attendance"
  const students = course.students
  const marked = students.filter(student => statuses[student._id]).length

  async function start() {
    setBusy(true)
    setError("")
    setSaved("")
    try {
      const { data } = await api.get(path)
      setStatuses(Object.fromEntries(data.marks.map(mark => [mark.student, mark.status])))
      setDate(data.date)
    } catch (err) {
      setError(err.response?.data?.message || "Unable to open attendance.")
    } finally {
      setBusy(false)
    }
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError("")
    try {
      const marks = students.map(({ _id }) => ({ student: _id, status: statuses[_id] }))
      await api.put(path, { date, marks })
      setSaved("Attendance saved for " + date + ".")
      setDate("")
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save attendance.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <div className="workspace-heading">
        <h2>Attendance</h2>
        {!date && students.length > 0 && (
          <button type="button" disabled={busy} onClick={start}>
            {busy ? "Opening..." : saved ? "Edit attendance" : "Start attendance"}
          </button>
        )}
      </div>
      {!students.length && <p>No students enrolled yet.</p>}
      {saved && <p role="status">{saved}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {date && (
        <form onSubmit={save}>
          <div className="workspace-heading">
            <p>{date} &middot; {marked} of {students.length} marked</p>
            {marked < students.length && (
              <button type="button" disabled={busy} onClick={() => setStatuses(
                Object.fromEntries(students.map(({ _id }) => [_id, statuses[_id] || "present"]))
              )}>Mark remaining present</button>
            )}
          </div>
          <table>
            <thead><tr><th>Student</th><th>Status</th></tr></thead>
            <tbody>
              {students.map(student => (
                <tr key={student._id}>
                  <th scope="row">{student.username}</th>
                  <td>
                    <select required disabled={busy} aria-label={"Attendance for " + student.username}
                      value={statuses[student._id] || ""}
                      onChange={event => setStatuses({ ...statuses, [student._id]: event.target.value })}>
                      <option value="">Select status</option>
                      <option value="present">Present</option>
                      <option value="late">Late</option>
                      <option value="absent">Absent</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="workspace-heading">
            <button type="button" disabled={busy} onClick={() => { setDate(""); setError("") }}>Cancel</button>
            <button disabled={busy || marked !== students.length}>{busy ? "Saving..." : "Save attendance"}</button>
          </div>
        </form>
      )}
    </section>
  )
}
