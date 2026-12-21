import { useState, useCallback } from 'react'
import { useSearchParams } from 'react-router'
import { PageHeader, Status } from '../components/Workspace'
import { Records, Filters, Table, Person } from '../admin/ui'
import Review from '../admin/Review'
import { actionable, distinct, matches, within } from '../admin/data'
import { duration } from '../utils/bookingTime'
import { bookingState, campusNow } from '../utils/campusTime'
import { useCampusMinute } from '../utils/useSchedule'
import { getAllBookings } from '../services/bookingService'

export default function BookingApprovalsPage() {
  const [params] = useSearchParams()
  const [f, filter] = useState(() => Object.fromEntries(params))
  const [id, open] = useState(params.get('review'))
  const [version, refresh] = useState(0)
  useCampusMinute()
  const now = +campusNow()
  const status = f.status || 'pending'
  const load = useCallback(async () => {
    const [rows, pending] = await Promise.all([
      getAllBookings(status === 'all' ? undefined : status),
      status === 'pending' || status === 'all' ? null : getAllBookings('pending'),
    ])
    return { rows, queue: pending || rows, loaded: status }
  }, [status])
  return (
    <main className="ad">
      <Records key={version} load={load}>
        {({ rows, queue, loaded }) => {
          const pending = queue.filter((r) => actionable(r, now))
          const results = rows
            .filter(
              (r) =>
                (status === 'all' || r.status === status) &&
                within(r.date, f) &&
                (!f.building || r.classroom?.building === f.building) &&
                (!f.phase || bookingState(r, now) === f.phase) &&
                matches(f.q, r.classroom?.name, r.user?.username, r.purpose),
            )
            .sort((a, b) => Number(actionable(b, now)) - Number(actionable(a, now)))
          const selected = rows.find((x) => x._id === id)
          return (
            <>
              <PageHeader
                title="Booking Approvals"
                description="Review requests and past decisions in Bahrain time."
              >
                <strong className="ad-tag">{pending.length} awaiting approval</strong>
              </PageHeader>
              <div className="ad-tabs">
                {['pending', 'approved', 'rejected', 'cancelled', 'all'].map((s) => (
                  <button key={s} aria-pressed={s === status} onClick={() => filter({ ...f, status: s })}>
                    {s}
                  </button>
                ))}
              </div>
              <Filters
                value={f}
                onChange={filter}
                dates
                placeholder="User, room or purpose"
                options={[
                  ['phase', 'All times', ['Upcoming', 'In progress', 'Completed']],
                  ['building', 'All buildings', distinct(rows.map((b) => b.classroom?.building))],
                ]}
              />
              {id && !selected && <p role="alert">This request is no longer available.</p>}
              {status !== loaded ? (
                <p role="status">Loading requests…</p>
              ) : (
                <Table
                  label="requests"
                  rows={results}
                  empty={rows.length ? 'No matching requests' : 'No requests yet'}
                  columns={[
                    ['Requester', (r) => <Person user={r.user} />, (r) => r.user?.username],
                    [
                      'Classroom',
                      (r) => (
                        <>
                          {r.classroom?.name || 'Unavailable'}
                          <small>{r.attendees} attendees</small>
                        </>
                      ),
                      (r) => r.classroom?.name,
                    ],
                    [
                      'Schedule',
                      (r) => (
                        <>
                          {r.date.slice(0, 10)}
                          <small>
                            {r.startTime} – {r.endTime} · {duration(r.startTime, r.endTime)}
                            {r.seriesId ? ' · Weekly' : ''}
                          </small>
                        </>
                      ),
                      (r) => r.date + r.startTime,
                    ],
                    ['Purpose', (r) => <span className="ad-clamp">{r.purpose}</span>],
                    [
                      'Status',
                      (r) => (
                        <>
                          <Status value={r.status} />
                          <small>{bookingState(r, now)}</small>
                        </>
                      ),
                      (r) => r.status,
                    ],
                    ['Details', (r) => <button onClick={() => open(r._id)}>Review</button>],
                  ]}
                />
              )}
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
