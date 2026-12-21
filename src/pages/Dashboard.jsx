import Loading from '../components/Loading'
import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarCheck,
  CalendarDays,
  Hourglass,
  BookOpen,
  ClipboardList,
  DoorOpen,
  Clock3,
} from 'lucide-react'
import { getMyBookings, getAllBookings } from '../services/bookingService'
import { getClassrooms } from '../services/classroomService'
import { loadPageData } from '../utils/requestControl'
import { TIME_ZONE_LABEL, bookingState, campusTimestamp, campusNow, campusToday } from '../utils/campusTime'

import { Skeleton, Failure, Illustration, Status } from '../components/Workspace'
import { useCampusMinute } from '../utils/useSchedule'
import { formatDay } from '../utils/bookingTime'
import RoomCover from '../components/RoomCover'

function formatBooking(oneBooking) {
  return `${oneBooking.classroom?.name || 'Classroom'} on ${oneBooking.date.slice(0, 10)}, ${oneBooking.startTime} - ${oneBooking.endTime}`
}

const shortcuts = [
  ['/classrooms', DoorOpen, 'Book a classroom'],
  ['/my-bookings', CalendarDays, 'My bookings'],
  ['/classes', BookOpen, 'My Classes'],
  ['/attendance', ClipboardList, 'Attendance records'],
  ['/attendance/me', CalendarCheck, 'My attendance'],
]

function InstructorDashboard({ unreadCount }) {
  const [myBookings, setMyBookings] = useState(null)
  const [message, setMessage] = useState('')
  const [retry, refresh] = useState(0)
  useCampusMinute()
  useEffect(
    () =>
      loadPageData(getMyBookings, {
        onData: setMyBookings,
        setError: setMessage,
        fallback: 'Could not load the dashboard.',
      }),
    [retry],
  )
  if (message) return <Failure message={message} retry={() => refresh(retry + 1)} />
  if (!myBookings) return <Skeleton type="metrics" count={3} />
  const all = [...myBookings.upcoming, ...myBookings.past]
  const now = campusNow().getTime()
  const time = (b) => campusTimestamp(b.date, b.startTime)
  const approved = all.filter((b) => b.status === 'approved').sort((a, b) => time(a) - time(b))
  const upcoming = approved.filter((b) => bookingState(b, now) !== 'Completed')
  const today = approved.filter((b) => b.date.slice(0, 10) === campusToday())
  const next = upcoming[0]
  const room = next?.classroom
  const mins = next && Math.ceil((time(next) - now) / 60000)
  const stats = [
    [CalendarCheck, 'Upcoming approved', upcoming.length, '/my-bookings?status=approved'],
    [
      Hourglass,
      'Awaiting approval',
      all.filter((b) => b.status === 'pending' && bookingState(b, now) !== 'Completed').length,
      '/my-bookings?tab=pending',
    ],
    [Bell, 'Unread notifications', unreadCount, '/notifications?tab=unread'],
  ]
  return (
    <>
      <div className="metrics">
        {stats.map(([Icon, title, value, path]) => (
          <Link to={path} key={title}>
            <span>
              <Icon size={22} />
            </span>
            <span>
              {title}
              <strong key={value}>{value}</strong>
            </span>
            <ArrowRight size={18} />
          </Link>
        ))}
      </div>
      <div className="day-grid">
        <section className="sheet next-class">
          <div className="section-line">
            <h2>{next && mins <= 0 ? 'In progress' : 'Next class'}</h2>
            {next && <Status value={next.status} />}
          </div>
          {next ? (
            <>
              {room && <RoomCover room={room} detail />}
              <h3>{next.purpose}</h3>
              <p>
                {room?.name || 'Classroom'}
                {room?.building && ' · ' + room.building}
                {room?.floor != null && ' · Floor ' + room.floor}
              </p>
              <p>
                {formatDay(next.date)} · {next.startTime} – {next.endTime}
              </p>
              <div className="actions">
                <Link to={'/attendance/session/' + next._id}>Class attendance</Link>
                {mins > 0 && (
                  <small>
                    Starts in{' '}
                    {mins < 60
                      ? mins + ' min'
                      : mins < 1440
                        ? Math.floor(mins / 60) + ' hr ' + (mins % 60) + ' min'
                        : Math.ceil(mins / 1440) + ' days'}
                  </small>
                )}
              </div>
            </>
          ) : (
            <div className="mini-empty">
              <Illustration name="calendar" />
              <strong>No upcoming approved classes</strong>
              <Link to="/classrooms">Browse classrooms</Link>
            </div>
          )}
        </section>
        <section className="sheet">
          <div className="section-line">
            <h2>Today</h2>
            <small>
              <Clock3 size={15} /> {TIME_ZONE_LABEL}
            </small>
          </div>
          {today.length ? (
            <ol className="agenda">
              {today.map((b) => (
                <li key={b._id} data-state={bookingState(b, now)}>
                  <time>
                    {b.startTime}
                    <small>{b.endTime}</small>
                  </time>
                  <Link to={'/attendance/session/' + b._id}>
                    <strong>{b.purpose}</strong>
                    <span>
                      {b.classroom?.name} · {bookingState(b, now)}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p>You have no approved bookings today.</p>
          )}
          <h3>Quick actions</h3>
          <div className="shortcuts">
            {shortcuts.map(([href, Icon, text]) => (
              <Link to={href} key={href}>
                <Icon size={18} />
                {text}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}

function AdminDashboard({ unreadCount }) {
  const [summary, setSummary] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const load = () => Promise.all([getAllBookings('pending'), getAllBookings('approved'), getClassrooms()])
    return loadPageData(load, {
      onData: ([pendingBookings, approvedBookings, allClassrooms]) => {
        setSummary({
          pendingBookings,
          todaysBookings: approvedBookings.filter((booking) => booking.date.slice(0, 10) === campusToday()),
          classroomsCount: allClassrooms.length,
          maintenanceCount: allClassrooms.filter((room) => room.status === 'maintenance').length,
        })
      },
      setError: setMessage,
      fallback: 'Could not load the dashboard',
    })
  }, [])

  if (!summary) {
    return message ? (
      <p className="card" role="status">
        {message}
      </p>
    ) : (
      <Loading />
    )
  }

  return (
    <>
      <div className="dashboard-cards">
        <div className="dashboard-card">
          <span className="stat-icon">
            <Hourglass size={20} />
          </span>
          <h3>Waiting for approval</h3>
          <p className="dashboard-number">{summary.pendingBookings.length}</p>
          <Link to="/admin/bookings">Review bookings</Link>
        </div>
        <div className="dashboard-card">
          <span className="stat-icon">
            <CalendarDays size={20} />
          </span>
          <h3>Classes today</h3>
          <p className="dashboard-number">{summary.todaysBookings.length}</p>
        </div>
        <div className="dashboard-card">
          <span className="stat-icon">
            <Building2 size={20} />
          </span>
          <h3>Classrooms</h3>
          <p className="dashboard-number">{summary.classroomsCount}</p>
          <p>Under maintenance: {summary.maintenanceCount}</p>
        </div>
        <div className="dashboard-card">
          <span className="stat-icon">
            <Bell size={20} />
          </span>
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
        <Link to="/admin/bookings">Booking approvals</Link>
        <Link to="/admin/classrooms">Manage classrooms</Link>
        <Link to="/admin/users">Manage users</Link>
        <Link to="/admin/classes">Manage classes</Link>
        <Link to="/attendance">Attendance</Link>
        <Link to="/admin/analytics">Analytics</Link>
      </p>
    </>
  )
}

function Dashboard({ user, unreadCount }) {
  const hour = campusNow().getUTCHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  return (
    <main className="dashboard">
      <div className="dashboard-hero">
        <div>
          <h1>
            {user.role === 'instructor' ? greeting : 'Welcome'}, <bdi>{user.username}</bdi>
          </h1>
          <p className="page-intro">
            {user.role} workspace &middot;{' '}
            {campusNow().toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              timeZone: 'UTC',
            })}
          </p>
        </div>
        {user.role === 'student' ? (
          <Link to="/attendance/me" className="btn btn-primary">
            My attendance <ArrowRight size={17} />
          </Link>
        ) : (
          <Link to="/classrooms" className="btn btn-primary">
            Browse classrooms <ArrowRight size={17} />
          </Link>
        )}
      </div>
      {user.role === 'admin' ? (
        <AdminDashboard unreadCount={unreadCount} />
      ) : user.role === 'instructor' ? (
        <InstructorDashboard unreadCount={unreadCount} />
      ) : (
        <div className="dashboard-cards">
          <Link className="dashboard-card" to="/notifications">
            <span className="stat-icon">
              <Bell size={20} />
            </span>
            <h3>Unread notifications</h3>
            <p className="dashboard-number">{unreadCount}</p>
          </Link>
          <Link className="dashboard-card" to="/classes">
            <span className="stat-icon">
              <BookOpen size={20} />
            </span>
            <h3>My Classes</h3>
          </Link>
        </div>
      )}
    </main>
  )
}

export default Dashboard
