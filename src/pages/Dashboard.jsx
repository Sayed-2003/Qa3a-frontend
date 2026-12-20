import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { Bell, Building2, CalendarCheck, CalendarDays, Hourglass } from 'lucide-react'
import { getMyBookings, getAllBookings } from '../services/bookingService'
import { getClassrooms } from '../services/classroomService'
import { fetchMyNotifications } from '../services/notificationService'
import { TIME_ZONE_LABEL, campusToday } from '../utils/campusTime'

function formatBooking(oneBooking) {
  return `${oneBooking.classroom?.name || 'Classroom'} on ${oneBooking.date.slice(0, 10)}, ${oneBooking.startTime} - ${oneBooking.endTime}`
}

function MemberDashboard({ user, unreadCount }) {
  const [myBookings, setMyBookings] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function getMyDashboard() {
      try {
        const response = await getMyBookings()
        setMyBookings(response)
      } catch (err) {
        setMessage(err.response?.data?.message || 'Could not load your bookings')
      }
    }

    getMyDashboard()
  }, [])

  if (!myBookings) {
    return message ? <p>{message}</p> : <p>Loading...</p>
  }

  const approvedBookings = myBookings.upcoming.filter((oneBooking) => oneBooking.status === 'approved')
  const pendingBookings = myBookings.upcoming.filter((oneBooking) => oneBooking.status === 'pending')
  const todaysBookings = approvedBookings.filter((oneBooking) => oneBooking.date.slice(0, 10) === campusToday())
  const nextBooking = approvedBookings[0]

  return (
    <>
      <div className="dashboard-cards">
        <div className="dashboard-card">
          <span className="stat-icon"><CalendarCheck size={20} /></span>
          <h3>Upcoming approved</h3>
          <p className="dashboard-number">{approvedBookings.length}</p>
        </div>
        <div className="dashboard-card">
          <span className="stat-icon"><Hourglass size={20} /></span>
          <h3>Waiting for approval</h3>
          <p className="dashboard-number">{pendingBookings.length}</p>
        </div>
        <div className="dashboard-card">
          <span className="stat-icon"><Bell size={20} /></span>
          <h3>Unread notifications</h3>
          <p className="dashboard-number">{unreadCount}</p>
        </div>
      </div>

      <h2>Next booking</h2>
      {nextBooking ? (
        <p>{formatBooking(nextBooking)} ({TIME_ZONE_LABEL}): {nextBooking.purpose}</p>
      ) : (
        <p>You have no approved bookings coming up.</p>
      )}

      <h2>Today</h2>
      {todaysBookings.length === 0 ? (
        <p>Nothing booked for today.</p>
      ) : (
        <ul className="list-cards">
          {todaysBookings.map((oneBooking) => (
            <li key={oneBooking._id}>
              {formatBooking(oneBooking)}: {oneBooking.purpose}{' '}
              {user.role === 'instructor' && (
                <Link to={`/attendance/session/${oneBooking._id}`}>Class attendance</Link>
              )}
            </li>
          ))}
        </ul>
      )}

      <h2>Quick links</h2>
      <p className="quick-links">
        <Link to="/classrooms">Book a classroom</Link> | {' '}
        <Link to="/my-bookings">My bookings</Link> | {' '}
        <Link to="/attendance/me">My attendance</Link> | {' '}
        <Link to="/calls">Video calls</Link>
      </p>
    </>
  )
}

function AdminDashboard({ unreadCount }) {
  const [summary, setSummary] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function getAdminDashboard() {
      try {
        const [pendingBookings, approvedBookings, allClassrooms] = await Promise.all([
          getAllBookings('pending'),
          getAllBookings('approved'),
          getClassrooms(),
        ])
        setSummary({
          pendingBookings,
          todaysBookings: approvedBookings.filter((oneBooking) => oneBooking.date.slice(0, 10) === campusToday()),
          classroomsCount: allClassrooms.length,
          maintenanceCount: allClassrooms.filter((oneClassroom) => oneClassroom.status === 'maintenance').length,
        })
      } catch (err) {
        setMessage(err.response?.data?.message || 'Could not load the dashboard')
      }
    }

    getAdminDashboard()
  }, [])

  if (!summary) {
    return message ? <p>{message}</p> : <p>Loading...</p>
  }

  return (
    <>
      <div className="dashboard-cards">
        <div className="dashboard-card">
          <span className="stat-icon"><Hourglass size={20} /></span>
          <h3>Waiting for approval</h3>
          <p className="dashboard-number">{summary.pendingBookings.length}</p>
          <Link to="/admin/bookings">Review bookings</Link>
        </div>
        <div className="dashboard-card">
          <span className="stat-icon"><CalendarDays size={20} /></span>
          <h3>Classes today</h3>
          <p className="dashboard-number">{summary.todaysBookings.length}</p>
        </div>
        <div className="dashboard-card">
          <span className="stat-icon"><Building2 size={20} /></span>
          <h3>Classrooms</h3>
          <p className="dashboard-number">{summary.classroomsCount}</p>
          <p>Under maintenance: {summary.maintenanceCount}</p>
        </div>
        <div className="dashboard-card">
          <span className="stat-icon"><Bell size={20} /></span>
          <h3>Unread notifications</h3>
          <p className="dashboard-number">{unreadCount}</p>
        </div>
      </div>

      <h2>Today's approved bookings ({TIME_ZONE_LABEL})</h2>
      {summary.todaysBookings.length === 0 ? (
        <p>No approved bookings today.</p>
      ) : (
        <ul className="list-cards">
          {summary.todaysBookings.map((oneBooking) => (
            <li key={oneBooking._id}>
              {formatBooking(oneBooking)}: {oneBooking.purpose} by {oneBooking.user?.username || '-'}{' '}
              <Link to={`/attendance/session/${oneBooking._id}`}>Attendance</Link>
            </li>
          ))}
        </ul>
      )}

      <h2>Quick links</h2>
      <p className="quick-links">
        <Link to="/admin/bookings">Booking approvals</Link> | {' '}
        <Link to="/admin/classrooms">Manage classrooms</Link> | {' '}
        <Link to="/admin/users">Manage users</Link> | {' '}
        <Link to="/attendance">Attendance</Link> | {' '}
        <Link to="/admin/analytics">Analytics</Link>
      </p>
    </>
  )
}

function Dashboard({ user }) {
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    async function getUnreadCount() {
      try {
        const response = await fetchMyNotifications()
        setUnreadCount(response.unreadCount)
      } catch {
        setUnreadCount(0)
      }
    }

    getUnreadCount()
  }, [])

  return (
    <div>
      <div className="dashboard-hero">
        <div>
          <h1>Welcome {user.username}</h1>
          <p className="page-intro">Signed in as {user.role}</p>
        </div>
        <Link to="/classrooms" className="btn btn-primary">Browse classrooms</Link>
      </div>
      {user.role === 'admin' ? (
        <AdminDashboard unreadCount={unreadCount} />
      ) : (
        <MemberDashboard user={user} unreadCount={unreadCount} />
      )}
    </div>
  )
}

export default Dashboard
