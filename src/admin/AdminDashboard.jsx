import { useState, lazy, Suspense } from 'react'
import { Link } from 'react-router'
import {
  Bell,
  CalendarDays,
  Building2,
  ClipboardCheck,
  ArrowUpRight,
  Plus,
  Users,
  BookOpen,
  ChartColumn,
} from 'lucide-react'
import { Empty, Skeleton } from '../components/Workspace'
import { Records, Metrics, Person } from './ui'
import { getAllBookings } from '../services/bookingService'
import { getClassrooms } from '../services/classroomService'
import { campusToday, campusNow, bookingState } from '../utils/campusTime'
import { useCampusMinute } from '../utils/useSchedule'
import { actionable, activity } from './data'
import Review from './Review'
const Trend = lazy(() => import('./Trend'))
async function load() {
  const [rooms, approved, pending] = await Promise.all([
    getClassrooms(),
    getAllBookings('approved'),
    getAllBookings('pending'),
  ])
  return { rooms, approved, pending }
}
export default function AdminDashboard({ user, unread }) {
  const [version, refresh] = useState(0),
    [selected, open] = useState(null),
    [days, range] = useState(7)
  useCampusMinute()
  const now = campusNow(),
    today = campusToday(),
    hour = now.getUTCHours()
  const schedule = '/admin/bookings?status=approved&from=' + today + '&to=' + today
  return (
    <main className="ad">
      <header className="ad-hero">
        <div>
          <span>
            {now.toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              timeZone: 'UTC',
            })}
          </span>
          <h1>
            Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'}, <bdi>{user.username}</bdi>
          </h1>
        </div>
        <Link to="/admin/bookings" className="btn">
          Review requests <ArrowUpRight size={18} />
        </Link>
      </header>
      <Records load={load} key={version}>
        {({ rooms, pending, approved }) => {
          const requests = pending
            .filter((b) => actionable(b, +now))
            .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
          const sessions = approved
            .filter((b) => b.date.slice(0, 10) === today)
            .sort((a, b) => a.startTime.localeCompare(b.startTime))
          const active = rooms.filter((r) => r.status === 'active').length
          return (
            <>
              <Metrics
                items={[
                  ['Awaiting approval', requests.length, 'Open requests', ClipboardCheck, '/admin/bookings'],
                  ['Today’s schedule', sessions.length, 'Approved bookings', CalendarDays, schedule],
                  [
                    'Active rooms',
                    active,
                    'Of ' + rooms.length + ' classrooms',
                    Building2,
                    '/admin/classrooms?status=active',
                  ],
                  ['Unread updates', unread, 'Notifications', Bell, '/notifications?tab=unread'],
                ]}
              />
              <div className="ad-grid">
                <section className="ad-panel">
                  <div className="ad-line">
                    <h2>Booking activity</h2>
                    <select aria-label="Booking period" value={days} onChange={(e) => range(+e.target.value)}>
                      {[7, 30, 90].map((n) => (
                        <option key={n} value={n}>
                          Last {n} days
                        </option>
                      ))}
                    </select>
                  </div>
                  <Suspense fallback={<Skeleton />}>
                    <Trend points={activity([...approved, ...pending], days, today)} />
                  </Suspense>
                </section>
                <section className="ad-panel">
                  <h2>Classroom status</h2>
                  <div
                    className="ad-ring"
                    style={{ '--fill': (rooms.length ? (100 * active) / rooms.length : 0) + '%' }}
                  >
                    <strong>
                      {rooms.length}
                      <small>Classrooms</small>
                    </strong>
                  </div>
                  {['active', 'maintenance'].map((s, i) => (
                    <Link key={s} className="ad-line ad-key" to={'/admin/classrooms?status=' + s}>
                      <span>{i ? 'Maintenance' : 'Active'}</span>
                      <b>{i ? rooms.length - active : active}</b>
                    </Link>
                  ))}
                </section>
                <section className="ad-panel">
                  <div className="ad-line">
                    <h2>Requests to review</h2>
                    <Link to="/admin/bookings">View all</Link>
                  </div>
                  {requests.slice(0, 4).map((b) => (
                    <button key={b._id} className="ad-request" onClick={() => open(b)}>
                      <Person user={b.user} detail={b.classroom?.name + ' · ' + b.purpose} />
                      <span>
                        {b.date.slice(0, 10)}
                        <small>
                          {b.startTime} – {b.endTime}
                        </small>
                      </span>
                      <ArrowUpRight size={18} />
                    </button>
                  ))}
                  {!requests.length && (
                    <Empty icon="records" title="All caught up">
                      No open requests to review.
                    </Empty>
                  )}
                </section>
                <section className="ad-panel">
                  <div className="ad-line">
                    <h2>Today’s schedule</h2>
                    <Link to={schedule}>View all</Link>
                  </div>
                  <small>Bahrain time · {now.toISOString().slice(11, 16)}</small>
                  {sessions.slice(0, 5).map((b) => (
                    <button key={b._id} className="ad-session" onClick={() => open(b)}>
                      <b>
                        {b.startTime} – {b.endTime}
                      </b>{' '}
                      · {bookingState(b, +now)}
                      <small>
                        {b.classroom?.name} · {b.user?.username}
                      </small>
                    </button>
                  ))}
                  {!sessions.length && <Empty icon="calendar" title="No bookings today" />}
                </section>
              </div>
              <div className="ad-actions">
                {[
                  ['Add classroom', '/admin/classrooms?new=1', Plus],
                  ['Manage users', '/admin/users', Users],
                  ['Create class', '/admin/classes?new=1', BookOpen],
                  ['Analytics', '/admin/analytics', ChartColumn],
                ].map(([title, url, Icon]) => (
                  <Link key={url} to={url}>
                    <Icon size={20} />
                    {title}
                  </Link>
                ))}
              </div>
              {selected && (
                <Review booking={selected} close={() => open(null)} reload={() => refresh((x) => x + 1)} />
              )}
            </>
          )
        }}
      </Records>
    </main>
  )
}
