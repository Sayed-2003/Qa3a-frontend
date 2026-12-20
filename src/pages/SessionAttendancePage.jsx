import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router'
import { createManualAttendance, fetchSessionAttendance, updateAttendance } from '../services/attendanceService'

function SessionAttendancePage() {
  const [session, setSession] = useState(null)
  const [message, setMessage] = useState('')
  const [notes, setNotes] = useState({})
  const [refreshCount, setRefreshCount] = useState(0)
  const [formData, setFormData] = useState({ student: '', status: 'absent' })
  const { bookingId } = useParams()

  useEffect(() => {
    async function getSession() {
      try {
        const response = await fetchSessionAttendance(bookingId)
        setSession(response)
      } catch (err) {
        setMessage(err.response?.data?.message || 'Could not load the attendance')
      }
    }

    getSession()
  }, [bookingId, refreshCount])

  function handleRefresh() {
    setMessage('')
    setRefreshCount(refreshCount + 1)
  }

  function handleNotesChange(event) {
    setNotes({ ...notes, [event.target.name]: event.target.value })
  }

  async function handleUpdate(attendanceId, updatedBody) {
    setMessage('')
    try {
      await updateAttendance(attendanceId, updatedBody)
      setRefreshCount(refreshCount + 1)
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not save the change')
    }
  }

  function handleChange(event) {
    setFormData({ ...formData, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    try {
      await createManualAttendance({ booking: bookingId, student: formData.student, status: formData.status })
      setFormData({ student: '', status: 'absent' })
      setRefreshCount(refreshCount + 1)
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not mark the student')
    }
  }

  if (!session) {
    return (
      <div>
        <h1>Class Attendance</h1>
        {message ? <p>{message}</p> : <p>Loading...</p>}
      </div>
    )
  }

  const checkInLink = session.checkInCode
    ? `${window.location.origin}/check-in?classroom=${session.booking.classroom._id}&code=${session.checkInCode}`
    : ''

  return (
    <div>
      <h1>Class Attendance</h1>

      <h2>{session.booking.classroom.name} | {session.booking.startTime} - {session.booking.endTime}</h2>
      <p>Date: {session.booking.date.slice(0, 10)}</p>
      <p>Class: {session.booking.purpose}</p>
      <p>Teacher: {session.booking.user?.username}</p>

      {checkInLink && (
        <p className="qr-link">
          Students check in with: <a href={checkInLink}>{checkInLink}</a>
        </p>
      )}

      <p className='session-counts'>
        Present: {session.counts.present} | Late: {session.counts.late} | Absent: {session.counts.absent} | Total: {session.total}
      </p>

      <button onClick={handleRefresh}>Refresh</button>
      <p>
        <Link to={`/class-chat/${bookingId}`}>Open class chat</Link>
      </p>

      <form className='toolbar' onSubmit={handleSubmit}>
        <h3>Mark a student who did not scan</h3>
        <label htmlFor='student'>Username: </label>
        <input
          type='text'
          id='student'
          name='student'
          value={formData.student}
          onChange={handleChange}
          required
        />
        <label htmlFor='status'> Status: </label>
        <select id='status' name='status' value={formData.status} onChange={handleChange}>
          <option value='present'>present</option>
          <option value='late'>late</option>
          <option value='absent'>absent</option>
        </select>
        <button>Mark</button>
      </form>

      {message && <p>{message}</p>}

      {session.attendance.length === 0 ? (
        <p>No one has checked in yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Email</th>
              <th>Checked in at</th>
              <th>Status</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {session.attendance.map((oneAttendance) => (
              <tr key={oneAttendance._id}>
                <td>{oneAttendance.student?.username}</td>
                <td>{oneAttendance.student?.email}</td>
                <td>
                  {oneAttendance.checkInTime
                    ? new Date(oneAttendance.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : '-'}
                </td>
                <td>
                  <select
                    value={oneAttendance.status}
                    onChange={(event) => handleUpdate(oneAttendance._id, { status: event.target.value })}
                  >
                    <option value="present">present</option>
                    <option value="late">late</option>
                    <option value="absent">absent</option>
                  </select>
                </td>
                <td>
                  <input
                    type="text"
                    name={oneAttendance._id}
                    value={notes[oneAttendance._id] ?? oneAttendance.notes ?? ''}
                    onChange={handleNotesChange}
                  />
                  <button onClick={() => handleUpdate(oneAttendance._id, { notes: notes[oneAttendance._id] ?? '' })}>
                    Save
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p>
        <Link to="/attendance/me">Back to My Attendance</Link>
      </p>
    </div>
  )
}

export default SessionAttendancePage
