import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowDownUp, ChevronRight, CalendarPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { loadPageData } from '../utils/requestControl'
import { getMyBookings, cancelBooking, cancelSeries } from '../services/bookingService'
import { fetchMyWaitlist, leaveWaitlist } from '../services/waitlistService'
import { Dialog, Empty, Failure, PageHeader, Segments, Skeleton, Status } from '../components/Workspace'
import { formatDay, duration } from '../utils/bookingTime'
import { TIME_ZONE_LABEL, bookingState } from '../utils/campusTime'
import { useCampusMinute } from '../utils/useSchedule'

const tabs = [
  ['upcoming', 'Upcoming'],
  ['pending', 'Pending'],
  ['past', 'Past'],
  ['all', 'All'],
]
const actions = {
  single: ['Cancel booking', cancelBooking],
  series: ['Cancel all upcoming weeks', cancelSeries],
  wait: ['Leave waitlist', leaveWaitlist],
}

export default function MyBookingsPage() {
  const [initial, updateParams] = useSearchParams()
  const [params, storeParams] = useState(initial)
  function setParams(next, options) {
    storeParams(new URLSearchParams(next))
    updateParams(next, options)
  }
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [wait, setWait] = useState([])
  const [waitError, setWaitError] = useState('')
  const [refresh, update] = useState(0)
  const [selected, select] = useState(null)
  const [action, confirm] = useState('')
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')
  const [descending, reverse] = useState(false)
  useCampusMinute()

  useEffect(
    () =>
      loadPageData(getMyBookings, { onData: setData, setError, fallback: 'Could not load your bookings.' }),
    [refresh],
  )
  useEffect(
    () =>
      loadPageData(fetchMyWaitlist, {
        onData: setWait,
        setError: setWaitError,
        fallback: 'Could not load the waitlist.',
      }),
    [refresh],
  )
  const tab = params.get('tab') || 'upcoming'
  const all = data ? [...data.upcoming, ...data.past] : []
  const fields = ['q', 'from', 'to', 'status']
  const [query, from, to, status] = fields.map((key) => params.get(key) || '')
  const filtered = all
    .filter((b) => {
      const past = bookingState(b) === 'Completed'
      const date = b.date.slice(0, 10)
      return (
        (tab === 'all' || (tab === 'past' ? past : !past && (tab !== 'pending' || b.status === 'pending'))) &&
        (!from || date >= from) &&
        (!to || date <= to) &&
        (!status || b.status === status) &&
        (b.classroom?.name + ' ' + b.purpose).toLowerCase().includes(query.toLowerCase())
      )
    })
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime) * (descending ? -1 : 1))

  function change({ target }) {
    const next = new URLSearchParams(params)
    if (target.value) next.set(target.name, target.value)
    else next.delete(target.name)
    setParams(next, { replace: true })
  }
  function close() {
    select(null)
    confirm('')
    setProblem('')
  }
  async function execute() {
    if (saving) return
    setSaving(true)
    setProblem('')
    try {
      const result = await actions[action][1](action === 'series' ? selected.seriesId : selected._id)
      toast.success(result?.message || (action === 'wait' ? 'Left the waitlist.' : 'Booking cancelled.'))
      close()
      update((n) => n + 1)
    } catch (err) {
      setProblem(err.response?.data?.message || 'Could not complete the change. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="ledger my-reservations">
      <PageHeader
        title="My Bookings"
        description={'Manage requests, approved sessions and past bookings · ' + TIME_ZONE_LABEL}
      >
        <Link className="btn btn-primary" to="/classrooms">
          <CalendarPlus size={18} />
          Book a classroom
        </Link>
      </PageHeader>
      <Segments
        label="Booking period"
        options={tabs}
        value={tab}
        onChange={(next) => {
          const filters = new URLSearchParams(params)
          filters.set('tab', next)
          if (next === 'pending') filters.delete('status')
          setParams(filters, { replace: true })
          reverse(next === 'past')
        }}
      />
      <div className="refine">
        <label>
          Search
          <input name="q" type="search" placeholder="Classroom or purpose" value={query} onChange={change} />
        </label>
        <label>
          From
          <input type="date" name="from" value={from} onChange={change} />
        </label>
        <label>
          To
          <input type="date" name="to" min={from} value={to} onChange={change} />
        </label>
        {tab !== 'pending' && (
          <label>
            Status
            <select name="status" value={status} onChange={change}>
              <option value="">All statuses</option>
              {['approved', 'pending', 'rejected', 'cancelled'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          disabled={!fields.some((k) => params.get(k))}
          onClick={() => setParams({ tab }, { replace: true })}
        >
          Reset
        </button>
      </div>
      {from && to && from > to && (
        <p className="error" role="alert">
          Choose an end date after the start date.
        </p>
      )}
      {error ? (
        <Failure message={error} retry={() => update(refresh + 1)} />
      ) : !data ? (
        <Skeleton />
      ) : filtered.length ? (
        <table className="responsive-data" key={tab}>
          <thead>
            <tr>
              <th>Classroom</th>
              <th aria-sort={descending ? 'descending' : 'ascending'}>
                <button onClick={() => reverse(!descending)}>
                  Session <ArrowDownUp size={14} />
                </button>
              </th>
              <th>Purpose</th>
              <th>Seats</th>
              <th>Status</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((b) => (
              <tr key={b._id}>
                <td data-label="Classroom">
                  <button className="row-title" onClick={() => select(b)}>
                    {b.classroom?.name || 'Classroom'}
                    <small>{b.classroom?.building}</small>
                  </button>
                </td>
                <td data-label="Session">
                  {formatDay(b.date)}
                  <small>
                    <bdi>
                      {b.startTime} – {b.endTime}
                    </bdi>
                    {b.seriesId && ' · Weekly'}
                  </small>
                </td>
                <td data-label="Purpose">{b.purpose}</td>
                <td data-label="Seats">{b.attendees}</td>
                <td data-label="Status">
                  <Status value={b.status} />
                  {b.status === 'pending' && bookingState(b) === 'Completed' && <small>Past request</small>}
                </td>
                <td data-label="Details">
                  <button
                    aria-label={'Details for ' + b.purpose}
                    className="icon-button"
                    onClick={() => select(b)}
                  >
                    <ChevronRight size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty
          icon="calendar"
          title="No matching bookings"
          action={
            <Link className="btn" to="/classrooms">
              Browse classrooms
            </Link>
          }
        >
          Try a different period or find a classroom for your next session.
        </Empty>
      )}
      {waitError && <Failure message={waitError} retry={() => update(refresh + 1)} />}
      {wait.length > 0 && (
        <section>
          <h2>My waitlist</h2>
          {wait.map((w) => (
            <div className="sheet actions" key={w._id}>
              <strong>{w.classroom?.name}</strong>
              {w.purpose} · {formatDay(w.date)} · {w.startTime} – {w.endTime}
              <button
                onClick={() => {
                  select(w)
                  confirm('wait')
                }}
              >
                Leave waitlist
              </button>
            </div>
          ))}
        </section>
      )}
      {selected && (
        <Dialog
          title={action ? actions[action][0] : 'Booking details'}
          onClose={close}
          className="booking-dialog"
        >
          <h3>
            {selected.classroom?.name} · {selected.purpose}
          </h3>
          <p>
            {formatDay(selected.date)} · {selected.startTime} – {selected.endTime} ·{' '}
            {duration(selected.startTime, selected.endTime)}
          </p>
          {problem && (
            <p className="error" role="alert">
              {problem}
            </p>
          )}
          {action ? (
            <>
              <p>
                {action === 'series'
                  ? 'Every future pending or approved session in this series will be cancelled.'
                  : 'This change cannot be undone.'}
              </p>
              <div className="actions">
                <button onClick={() => (action === 'wait' ? close() : confirm(''))} disabled={saving}>
                  Go back
                </button>
                <button className="btn-danger" onClick={execute} disabled={saving}>
                  {saving ? 'Saving…' : actions[action][0]}
                </button>
              </div>
            </>
          ) : (
            <>
              <Status value={selected.status} />
              <p>
                {selected.attendees} attendees
                {selected.classroom?.capacity && ' · ' + selected.classroom.capacity + ' seats'}
              </p>
              {selected.createdAt && <p>Submitted {formatDay(selected.createdAt)}</p>}
              <p>Admin note · {selected.adminNote || 'None'}</p>
              {selected.status === 'approved' && (
                <p>
                  <Link to={'/attendance/session/' + selected._id}>View class attendance</Link>
                </p>
              )}
              {['approved', 'pending'].includes(selected.status) &&
                bookingState(selected) !== 'Completed' && (
                  <div className="actions">
                    <button onClick={() => confirm('single')}>Cancel booking</button>
                    {selected.seriesId && (
                      <button onClick={() => confirm('series')}>Cancel upcoming weeks</button>
                    )}
                  </div>
                )}
            </>
          )}
        </Dialog>
      )}
    </main>
  )
}
