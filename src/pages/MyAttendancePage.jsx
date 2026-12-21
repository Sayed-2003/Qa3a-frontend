import { canScan } from '../utils/checkIn'
import { loadPageData } from '../utils/requestControl'
import { Empty, PageHeader, Skeleton, Failure, Status } from '../components/Workspace'
import { useCampusMinute } from '../utils/useSchedule'
import { clockText, formatDay } from '../utils/bookingTime'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import toast from 'react-hot-toast'
import { checkIn, getMyAttendance, getMyUpcomingBookings } from '../services/attendanceService'
import { TIME_ZONE_LABEL, localTime, campusNowMinutes, campusToday } from '../utils/campusTime'

function getErrorMessage(err, fallback) {
  return err?.response?.data?.message || fallback
}

function isClassSession(booking) {
  return ['instructor', 'admin'].includes(booking?.user?.role)
}

function formatDate(value) {
  return value ? value.slice(0, 10) : '-'
}

function minutesOf(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function checkInState(booking) {
  const nowMinutes = campusNowMinutes()
  if (nowMinutes < minutesOf(booking.startTime) - 15) return 'notOpen'
  if (nowMinutes > minutesOf(booking.endTime)) return 'ended'
  return 'open'
}

function MyAttendancePage({ user }) {
  const [bookings, setBookings] = useState([])
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useCampusMinute()
  const [retry, refresh] = useState(0)
  const [issue, setIssue] = useState('')
  const [checkingId, setCheckingId] = useState(null)

  useEffect(() => {
    return loadPageData(
      () => Promise.all([user.role === 'student' ? [] : getMyUpcomingBookings(), getMyAttendance()]),
      {
        onData: ([upcoming, history]) => {
          setBookings(upcoming)
          setRecords(history)
        },
        setError,
        setLoading,
        fallback: 'Unable to load your attendance.',
      },
    )
  }, [retry, user.role])

  async function handleCheckIn(booking) {
    setError('')
    setIssue('')
    setCheckingId(booking._id)
    try {
      await checkIn(booking._id)
      setRecords(await getMyAttendance())
      const message = `Checked in to ${booking.classroom?.name || 'the classroom'}.`
      toast.success(message)
    } catch (err) {
      const message = getErrorMessage(err, 'Unable to check in.')
      setIssue(message)
    } finally {
      setCheckingId(null)
    }
  }

  const checkedInBookings = records.map((record) => record.booking?._id || record.booking)
  const todaysBookings = bookings.filter(
    (booking) => booking.status === 'approved' && formatDate(booking.date) === campusToday(),
  )

  return (
    <main className="ledger personal">
      <PageHeader title="My Attendance" description={'Your own check-ins and history · ' + TIME_ZONE_LABEL}>
        <div className="actions">
          {canScan() && (
            <Link to="/check-in" className="btn">
              Scan QR code
            </Link>
          )}
          {user.role === 'instructor' && (
            <Link to="/attendance" className="btn">
              Attendance records
            </Link>
          )}
        </div>
      </PageHeader>
      {issue && (
        <p className="error" role="alert">
          {issue}
        </p>
      )}
      {error ? (
        <Failure message={error} retry={() => refresh(retry + 1)} />
      ) : loading ? (
        <Skeleton />
      ) : (
        <>
          <h2>Today’s bookings</h2>
          {!loading && todaysBookings.length === 0 && (
            <Empty icon="personal" title="No approved bookings today">
              {user.role === 'student'
                ? 'Scan the classroom QR code with your phone to check in.'
                : 'Your personal check-in opens 15 minutes before each approved session.'}
            </Empty>
          )}
          {todaysBookings.length > 0 && (
            <table className="responsive-data">
              <thead>
                <tr>
                  <th>Classroom</th>
                  <th>Time</th>
                  <th>Purpose</th>
                  <th>Check in</th>
                  {user?.role === 'instructor' && <th>Class attendance</th>}
                </tr>
              </thead>
              <tbody>
                {todaysBookings.map((booking) => (
                  <tr key={booking._id}>
                    <td data-label="Classroom">{booking.classroom?.name}</td>
                    <td data-label="Session">
                      {booking.startTime} - {booking.endTime}
                    </td>
                    <td data-label="Purpose">{booking.purpose}</td>
                    <td data-label="Check in">
                      {checkedInBookings.includes(booking._id) ? (
                        <Status
                          value={
                            records.find((r) => (r.booking?._id || r.booking) === booking._id)?.status ||
                            'Recorded'
                          }
                        />
                      ) : booking.classroom?.status === 'maintenance' ? (
                        'Under maintenance'
                      ) : checkInState(booking) === 'notOpen' ? (
                        `Opens ${clockText(minutesOf(booking.startTime) - 15)}`
                      ) : checkInState(booking) === 'ended' ? (
                        'Ended'
                      ) : (
                        <button type="button" disabled={!!checkingId} onClick={() => handleCheckIn(booking)}>
                          {checkingId === booking._id ? 'Checking in...' : 'Check in'}
                        </button>
                      )}
                    </td>
                    {user?.role === 'instructor' && (
                      <td data-label="Class attendance">
                        <Link to={`/attendance/session/${booking._id}`}>View attendance</Link>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2>History</h2>
          {!loading && records.length === 0 && (
            <p className="sheet">Your check-ins will appear here after a session.</p>
          )}
          {records.length > 0 && (
            <table className="responsive-data">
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
                    <td data-label="Date">{formatDay(record.date)}</td>
                    <td data-label="Class or classroom">{record.className || record.classroom?.name || '-'}</td>
                    <td data-label="Session">
                      {record.booking ? `${record.booking.startTime} - ${record.booking.endTime}` : '-'}
                    </td>
                    <td data-label="Status">
                      <Status value={record.status} />
                    </td>
                    <td data-label="Checked in">{localTime(record.checkInTime)}</td>
                    <td data-label="Notes">{record.notes || '-'}</td>
                    <td data-label="Class chat">
                      {['present', 'late'].includes(record.status) && isClassSession(record.booking) ? (
                        <Link to={`/class-chat/${record.booking?._id || record.booking}`}>Open chat</Link>
                      ) : (
                        '-'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </main>
  )
}

export default MyAttendancePage
