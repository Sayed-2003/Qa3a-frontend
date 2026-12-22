import AdminDashboard from '../admin/AdminDashboard'
import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  CalendarDays,
  Hourglass,
  BookOpen,
  ClipboardList,
  DoorOpen,
  Clock3,
} from 'lucide-react'
import { getMyClasses } from '../services/classService'
import { getMyBookings } from '../services/bookingService'
import { loadPageData } from '../utils/requestControl'
import { TIME_ZONE_LABEL, bookingState, campusTimestamp, campusNow, campusToday } from '../utils/campusTime'

import { Skeleton, Failure, Illustration, Status } from '../components/Workspace'
import { useCampusMinute } from '../utils/useSchedule'
import { formatDay } from '../utils/bookingTime'
import RoomCover from '../components/RoomCover'

const shortcuts = [
  ['/classrooms', DoorOpen, 'Book a classroom'],
  ['/my-bookings', CalendarDays, 'My bookings'],
  ['/classes', BookOpen, 'My Classes'],
  ['/attendance', ClipboardList, 'Attendance records'],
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
                <Link to="/my-bookings">View bookings</Link>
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
                  <Link to="/my-bookings">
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

function StudentClassCount() {
  const [count, setCount] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => loadPageData(getMyClasses, {
    onData: (classes) => setCount(classes.length),
    setError,
    fallback: 'Unable to load classes.',
  }), [])

  return (
    <p className="dashboard-number" aria-live="polite">
      {error ? <small>Unavailable</small> : count ?? '...'}
    </p>
  )
}

function Dashboard({ user, unreadCount }) {
  if (user.role === 'admin') return <AdminDashboard user={user} unread={unreadCount} />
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
      {user.role === 'instructor' ? (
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
            <StudentClassCount key={user._id} />
          </Link>
        </div>
      )}
    </main>
  )
}

export default Dashboard
