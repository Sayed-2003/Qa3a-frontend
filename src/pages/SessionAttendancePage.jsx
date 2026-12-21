import { AttendanceTable } from '../admin/Attendance'
import { loadPageData } from '../utils/requestControl'
import { QRCodeSVG } from 'qrcode.react'
import { localTime } from '../utils/campusTime'
import { Empty, PageHeader, Skeleton } from '../components/Workspace'
import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router'
import {
  createManualAttendance,
  fetchSessionAttendance,
  updateAttendance,
} from '../services/attendanceService'

function SessionAttendancePage({ user }) {
  const [saving, setSaving] = useState(false)
  const [session, setSession] = useState(null)
  const [message, setMessage] = useState('')
  const [notes, setNotes] = useState({})
  const [refreshCount, setRefreshCount] = useState(0)
  const [formData, setFormData] = useState({ student: '', status: 'absent' })
  const { bookingId } = useParams()

  useEffect(() => {
    return loadPageData(() => fetchSessionAttendance(bookingId), {
      onData: setSession,
      setError: setMessage,
      fallback: 'Could not load the attendance',
    })
  }, [bookingId, refreshCount])

  function handleRefresh() {
    setMessage('')
    setRefreshCount(refreshCount + 1)
  }

  function handleNotesChange(event) {
    setNotes({ ...notes, [event.target.name]: event.target.value })
  }

  async function handleUpdate(attendanceId, updatedBody) {
    if (saving) return
    setSaving(true)
    setMessage('')
    try {
      await updateAttendance(attendanceId, updatedBody)
      setRefreshCount(refreshCount + 1)
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not save the change')
    } finally {
      setSaving(false)
    }
  }

  function handleChange(event) {
    setFormData({ ...formData, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setMessage('')
    try {
      await createManualAttendance({ booking: bookingId, student: formData.student, status: formData.status })
      setFormData({ student: '', status: 'absent' })
      setRefreshCount(refreshCount + 1)
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not mark the student')
    } finally {
      setSaving(false)
    }
  }

  if (!session) {
    return (
      <div>
        <h1>Class Attendance</h1>
        {message ? (
          <>
            <p role="alert">{message}</p>
            <button onClick={handleRefresh}>Try again</button>
          </>
        ) : (
          <Skeleton />
        )}
      </div>
    )
  }

  const checkInLink =
    session.checkInCode && session.booking.classroom?._id
      ? `${window.location.origin}/check-in?classroom=${session.booking.classroom._id}&code=${session.checkInCode}`
      : ''

  return (
    <main className="ledger session">
      <PageHeader
        title="Class Attendance"
        description={session.booking.purpose + ' · ' + session.booking.user?.username}
      >
        <div className="actions">
          <button onClick={handleRefresh}>Refresh</button>
          <Link className="btn btn-primary" to={'/class-chat/' + bookingId}>
            Open class chat
          </Link>
        </div>
      </PageHeader>
      <section className="sheet">
        <h2>{session.booking.classroom?.name || 'Classroom unavailable'}</h2>
        <p>
          {session.booking.date.slice(0, 10)} · {session.booking.startTime} – {session.booking.endTime} ·
          Bahrain time
        </p>
        <div className="record-count">
          <strong>{session.total} records</strong>
          {Object.entries(session.counts).map(([key, value]) => (
            <span key={key} className={'status-tag status-' + key}>
              {key} · {value}
            </span>
          ))}
        </div>
        {checkInLink && (
          <details>
            <summary>Show student check-in code</summary>
            <QRCodeSVG value={checkInLink} size={192} marginSize={4} title="Student check-in QR code" />
            <p>
              <a href={checkInLink}>Student check-in link</a>
            </p>
          </details>
        )}
      </section>
      <form className="toolbar" onSubmit={handleSubmit}>
        <h3>Mark a student who did not scan</h3>
        <label htmlFor="student">Username: </label>
        <input
          type="text"
          id="student"
          name="student"
          value={formData.student}
          onChange={handleChange}
          required
        />
        <label htmlFor="status"> Status: </label>
        <select id="status" name="status" value={formData.status} onChange={handleChange}>
          <option value="present">present</option>
          <option value="late">late</option>
          <option value="absent">absent</option>
        </select>
        <button type="submit" disabled={saving}>
          Mark
        </button>
      </form>

      {message && (
        <p role="alert" className="error">
          {message}
        </p>
      )}

      {session.attendance.length === 0 ? (
        <Empty title="No attendance recorded yet" icon="records">
          Share the classroom code or mark a student manually.
        </Empty>
      ) : user?.role === 'admin' ? (
        <div className="ad">
          <AttendanceTable session visible={session.attendance} update={handleRefresh} />
        </div>
      ) : (
        <table className="responsive-data">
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
                <td data-label="Student">{oneAttendance.student?.username}</td>
                <td data-label="Email">{oneAttendance.student?.email}</td>
                <td data-label="Checked in">
                  {oneAttendance.checkInTime ? localTime(oneAttendance.checkInTime) : '-'}
                </td>
                <td data-label="Status">
                  <select
                    disabled={saving}
                    aria-label={'Status for ' + oneAttendance.student?.username}
                    value={oneAttendance.status}
                    onChange={(event) => handleUpdate(oneAttendance._id, { status: event.target.value })}
                  >
                    <option value="present">present</option>
                    <option value="late">late</option>
                    <option value="absent">absent</option>
                  </select>
                </td>
                <td data-label="Notes">
                  <input
                    type="text"
                    aria-label={'Notes for ' + oneAttendance.student?.username}
                    maxLength={200}
                    name={oneAttendance._id}
                    value={notes[oneAttendance._id] ?? oneAttendance.notes ?? ''}
                    onChange={handleNotesChange}
                  />
                  <button
                    disabled={saving}
                    onClick={() =>
                      handleUpdate(oneAttendance._id, {
                        notes: notes[oneAttendance._id] ?? oneAttendance.notes ?? '',
                      })
                    }
                  >
                    Save
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p>
        {user?.role === 'admin' ? (
          <Link to="/attendance">Back to Attendance Records</Link>
        ) : (
          <Link to="/attendance/me">Back to My Attendance</Link>
        )}
      </p>
    </main>
  )
}

export default SessionAttendancePage
