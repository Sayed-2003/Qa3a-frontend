import { loadPageData } from "../utils/requestControl"
import Loading from "../components/Loading"
import { useEffect, useState } from "react"
import { Link } from "react-router"
import toast from "react-hot-toast"
import { checkIn, getMyAttendance, getMyUpcomingBookings } from "../services/attendanceService"
import { TIME_ZONE_LABEL, campusNowMinutes, campusToday } from "../utils/campusTime"

function getErrorMessage(err, fallback) {
  return err?.response?.data?.message || fallback
}

function isClassSession(booking) {
  return ["instructor", "admin"].includes(booking?.user?.role)
}

function formatDate(value) {
  return value ? value.slice(0, 10) : "-"
}

function formatTime(value) {
  return value ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-"
}

function minutesOf(time) {
  const [hours, minutes] = time.split(":").map(Number)
  return hours * 60 + minutes
}

function checkInState(booking) {
  const nowMinutes = campusNowMinutes()
  if (nowMinutes < minutesOf(booking.startTime) - 15) return "notOpen"
  if (nowMinutes > minutesOf(booking.endTime)) return "ended"
  return "open"
}

function MyAttendancePage({ user }) {
  const [bookings, setBookings] = useState([])
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [checkingId, setCheckingId] = useState(null)

  useEffect(() => {
    return loadPageData(() => Promise.all([getMyUpcomingBookings(), getMyAttendance()]), {
      onData: ([upcoming, history]) => {
        setBookings(upcoming)
        setRecords(history)
      },
      setError,
      setLoading,
      fallback: "Unable to load your attendance.",
    })
  }, [])

  async function handleCheckIn(booking) {
    setError("")
    setMessage("")
    setCheckingId(booking._id)
    try {
      await checkIn(booking._id)
      setRecords(await getMyAttendance())
      const message = `Checked in to ${booking.classroom?.name || "the classroom"}.`
      setMessage(message)
      toast.success(message)
    } catch (err) {
      const message = getErrorMessage(err, "Unable to check in.")
      setError(message)
      toast.error(message)
    } finally {
      setCheckingId(null)
    }
  }

  const checkedInBookings = records.map((record) => record.booking?._id || record.booking)
  const todaysBookings = bookings.filter(
    (booking) => booking.status === "approved" && formatDate(booking.date) === campusToday(),
  )

  return (
    <main>
      <h1>My Attendance</h1>

      {error && <p className="error">{error}</p>}
      {message && <p>{message}</p>}
      {loading && <Loading />}

      <h2>Today's bookings</h2>
      {!loading && todaysBookings.length === 0 && <p>No approved bookings for today.</p>}
      {todaysBookings.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Classroom</th>
              <th>Time</th>
              <th>Purpose</th>
              <th>Check in</th>
              {user?.role === "instructor" && <th>Class attendance</th>}
            </tr>
          </thead>
          <tbody>
            {todaysBookings.map((booking) => (
              <tr key={booking._id}>
                <td>{booking.classroom?.name}</td>
                <td>{booking.startTime} - {booking.endTime}</td>
                <td>{booking.purpose}</td>
                <td>
                  {checkedInBookings.includes(booking._id) ? (
                    <span className="badge badge--present">Checked in</span>
                  ) : checkInState(booking) === "notOpen" ? (
                    `Opens 15 minutes before ${booking.startTime} (${TIME_ZONE_LABEL})`
                  ) : checkInState(booking) === "ended" ? (
                    "Ended"
                  ) : (
                    <button
                      type="button"
                      disabled={checkingId === booking._id}
                      onClick={() => handleCheckIn(booking)}
                    >
                      {checkingId === booking._id ? "Checking in..." : "Check in"}
                    </button>
                  )}
                </td>
                {user?.role === "instructor" && (
                  <td>
                    <Link to={`/attendance/session/${booking._id}`}>View attendance</Link>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>History</h2>
      {!loading && records.length === 0 && <p>No attendance records yet.</p>}
      {records.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Class or classroom</th>
              <th>Time</th>
              <th>Status</th>
              <th>Checked in at</th>
              <th>Notes</th>
              <th>Class chat</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record._id}>
                <td>{formatDate(record.date)}</td>
                <td>{record.className || record.classroom?.name || "-"}</td>
                <td>{record.booking ? `${record.booking.startTime} - ${record.booking.endTime}` : "-"}</td>
                <td><span className={`badge badge--${record.status}`}>{record.status}</span></td>
                <td>{formatTime(record.checkInTime)}</td>
                <td>{record.notes || "-"}</td>
                <td>
                  {["present", "late"].includes(record.status) && isClassSession(record.booking) ? (
                    <Link to={`/class-chat/${record.booking?._id || record.booking}`}>Open chat</Link>
                  ) : (
                    "-"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}

export default MyAttendancePage
