import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { CalendarCheck, Users, Building2, UserX, ClipboardList } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts'
import { fetchAnalyticsSummary } from '../services/analyticsService'
import { PageHeader, Empty, Failure, Skeleton } from '../components/Workspace'
import { Metrics, Table } from '../admin/ui'
import { campusToday } from '../utils/campusTime'
import { dayOffset } from '../admin/data'
const series = ['approved', 'pending', 'rejected', 'cancelled']
const colors = ['#2855f5', '#df9123', '#cd4056', '#8293ad']
function Distribution({ data }) {
  const [focus, set] = useState(null)
  if (!data.total) return <Empty icon="calendar" title="No bookings in this period" />
  const stops = series.map((s, i) => {
    const start = series.slice(0, i).reduce((value, key) => value + (100 * data[key]) / data.total, 0)
    const end = start + (100 * data[s]) / data.total
    const stop = colors[i] + ' ' + start + '% ' + end + '%'
    return stop
  })
  return (
    <div className="ad-distribution">
      <div className="ad-ring" style={{ background: 'conic-gradient(' + stops.join(',') + ')' }}>
        <strong>
          {focus ? data[focus] : data.total}
          <small>{focus || 'Bookings'}</small>
        </strong>
      </div>
      <div>
        {series.map((s, i) => (
          <button
            className="ad-line"
            key={s}
            style={{ '--dot': colors[i] }}
            onFocus={() => set(s)}
            onBlur={() => set(null)}
            onMouseEnter={() => set(s)}
            onMouseLeave={() => set(null)}
            onClick={() => set(s)}
          >
            <span>{s}</span>
            <b>
              {data[s]} · {Math.round((100 * data[s]) / data.total)}%
            </b>
          </button>
        ))}
      </div>
    </div>
  )
}
function Bars({ title, rows, field }) {
  return (
    <section className="ad-panel">
      <h2>{title}</h2>
      <small>Approved booking starts · Bahrain time</small>
      {!rows.some((r) => r.bookings) ? (
        <Empty title="No approved bookings" icon="calendar" />
      ) : (
        <>
          <ResponsiveContainer width="100%" height={205}>
            <BarChart data={rows} margin={{ top: 16 }}>
              <CartesianGrid vertical={false} strokeDasharray="4 4" />
              <XAxis dataKey={field} tickLine={false} />
              <YAxis width={32} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip cursor={{ fill: '#edf3ff' }} />
              <Bar
                name="Bookings"
                dataKey="bookings"
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
                fill="#2855f5"
                animationDuration={480}
                isAnimationActive={!matchMedia('(prefers-reduced-motion:reduce)').matches}
              />
            </BarChart>
          </ResponsiveContainer>
          <details>
            <summary>View counts</summary>
            {rows.map((r) => (
              <p key={r[field]}>
                {r[field]} · {r.bookings}
              </p>
            ))}
          </details>
        </>
      )}
    </section>
  )
}
function Report({ data }) {
  const { totals, attendance: a, noShows, range } = data
  const total = a.present + a.late + a.absent
  const rooms = '/admin/bookings?status=approved&from=' + range.from + '&to=' + range.to + '&q='
  return (
    <>
      <Metrics
        items={[
          ['Bookings', totals.bookings.total, range.days + ' days', CalendarCheck],
          ['Attendance', total ? a.attendedRate + '%' : '—', total + ' records', ClipboardList],
          ['No-shows', noShows.total, 'Ended bookings', UserX],
          ['Users', totals.users.total, 'Current accounts', Users, '/admin/users'],
          [
            'Classrooms',
            totals.classrooms.total,
            totals.classrooms.maintenance + ' in maintenance now',
            Building2,
            '/admin/classrooms',
          ],
        ]}
      />
      <div className="ad-grid">
        <Bars title="Peak hours" rows={data.peakHours} field="hour" />
        <section className="ad-panel">
          <h2>Booking status</h2>
          <Distribution data={totals.bookings} />
        </section>
        <section className="ad-panel">
          <h2>Busiest classrooms</h2>
          <small>Approved bookings · Hours booked</small>
          {data.busiestRooms.map((r) => (
            <Link className="ad-rank" key={r.name} to={rooms + encodeURIComponent(r.name)}>
              <span className="ad-line">
                {r.name}
                <b>
                  {r.bookings} · {r.hours.toFixed(1)} h
                </b>
              </span>
              <progress value={r.bookings} max={data.busiestRooms[0].bookings} />
            </Link>
          ))}
          {!data.busiestRooms.length && <Empty title="No approved bookings" icon="door" />}
        </section>
        <section className="ad-panel">
          <h2>Occupancy</h2>
          <small>Booked hours ÷ scheduled hours (08:00–22:00 daily, including maintenance days)</small>
          <div className="ad-scroll">
            {data.occupancy.map((r) => (
              <div className="ad-rank" key={r.name}>
                <span className="ad-line">
                  {r.name}
                  <b>{r.availableHours ? r.rate + '%' : '—'}</b>
                </span>
                <progress max="100" value={r.rate} />
                <small>
                  {r.bookedHours.toFixed(1)} / {r.availableHours} h
                </small>
              </div>
            ))}
            {!data.occupancy.length && <p>No classrooms.</p>}
          </div>
        </section>
        <Bars title="Busiest days" rows={data.peakDays} field="day" />
        <section className="ad-panel">
          <h2>Attendance</h2>
          <small>Present and late records count as attended.</small>
          {['present', 'late', 'absent'].map((k) => (
            <div className="ad-rank" key={k}>
              <span className="ad-line">
                {k}
                <b>{a[k]}</b>
              </span>
              <progress max={total || 1} value={a[k]} />
            </div>
          ))}
          <small>
            Current accounts · {totals.users.student} students · {totals.users.instructor} instructors ·{' '}
            {totals.users.admin} admins
          </small>
        </section>
      </div>
      <section className="ad-panel">
        <h2>Recent no-shows</h2>
        <p>Ended approved bookings without a present or late check-in.</p>
        <Table
          rows={noShows.recent}
          label="recent bookings"
          empty="No no-shows"
          hint="No bookings met this definition during the selected period."
          columns={[
            ['Classroom', (r) => r.room, (r) => r.room],
            ['Date', (r) => r.date.slice(0, 10), (r) => r.date],
            ['Schedule', (r) => r.startTime + ' – ' + r.endTime],
            ['Purpose', (r) => r.purpose],
            ['Owner', (r) => r.bookedBy || '—'],
            ['Details', (r) => <Link to={'/attendance/session/' + r._id}>Attendance</Link>],
          ]}
        />
      </section>
    </>
  )
}
export default function AnalyticsPage() {
  const today = campusToday()
  const [form, set] = useState({ from: dayOffset(-29, today), to: today }),
    [period, apply] = useState(form)
  const [data, show] = useState(null),
    [error, fail] = useState(''),
    [loading, wait] = useState(true)
  useEffect(() => {
    let live = true
    fetchAnalyticsSummary(period)
      .then((result) => {
        if (live) show(result)
      })
      .catch((err) => {
        if (live) fail(err.response?.data?.message || 'Unable to load analytics.')
      })
      .finally(() => {
        if (live) wait(false)
      })
    return () => {
      live = false
    }
  }, [period])
  function run(next) {
    set(next)
    apply({ ...next })
    wait(true)
    fail('')
  }
  return (
    <main className="ad">
      <PageHeader
        title="Analytics and Reports"
        description={
          data
            ? 'Reporting period · ' + data.range.from + ' – ' + data.range.to
            : 'Bookings, attendance and classroom use'
        }
      />
      <form
        className="ad-tools"
        onSubmit={(e) => {
          e.preventDefault()
          run(form)
        }}
      >
        {[7, 30, 90, 'Month'].map((n) => (
          <button
            type="button"
            key={n}
            onClick={() =>
              run({ from: n === 'Month' ? today.slice(0, 8) + '01' : dayOffset(1 - n, today), to: today })
            }
          >
            {n === 'Month' ? 'This month' : n + ' days'}
          </button>
        ))}
        <label>
          From
          <input
            required
            type="date"
            max={form.to}
            value={form.from}
            onChange={(e) => set({ ...form, from: e.target.value })}
          />
        </label>
        <label>
          To
          <input
            required
            type="date"
            min={form.from}
            value={form.to}
            onChange={(e) => set({ ...form, to: e.target.value })}
          />
        </label>
        <button className="btn-primary" disabled={loading}>
          Apply
        </button>
      </form>
      {error ? (
        <Failure message={error} retry={() => run(period)} />
      ) : data ? (
        <div className="ad-report" aria-busy={loading}>
          <Report data={data} />
        </div>
      ) : (
        <Skeleton count={6} />
      )}
    </main>
  )
}
