import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { CalendarPlus, Clock3 } from 'lucide-react'
import { useSchedule } from '../utils/useSchedule'
import { TIME_ZONE_LABEL, campusToday } from '../utils/campusTime'
import { CONFLICT, clockText, duration, minutes, rangeError } from '../utils/bookingTime'
import { Empty, Failure, Skeleton } from './Workspace'

function Timeline({ data, earliest, start, end, choose }) {
  const from = minutes(data.operatingHours.startTime)
  const to = minutes(data.operatingHours.endTime)
  const position = (n) => ((n - from) / (to - from)) * 100 + '%'
  const labels = [from, from + Math.round((to - from) / 120) * 60, to]
  const free = data.freeSlots
    .map((s) => [Math.max(earliest, minutes(s.startTime)), minutes(s.endTime)])
    .filter(([a, b]) => a < b)
  const valid = !rangeError(data, start, end, earliest)
  // Pointer presses use the nearest quarter hour. Native time inputs still
  // accept exact minutes and the free-period buttons select an entire gap.
  function pick(event, a, b) {
    const rect = event.currentTarget.getBoundingClientRect()
    const point = event.detail ? a + ((b - a) * (event.clientX - rect.left)) / rect.width : a
    const requested = event.detail ? Math.round(point / 15) * 15 : a
    const first = Math.max(a, Math.min(Math.max(a, b - 15), requested))
    choose(clockText(first), clockText(Math.min(b, first + 60)))
  }
  return (
    <>
      <div dir="ltr" className="day-track" role="group" aria-label="Select a start time on the timeline">
        <div>
          {labels.map((n) => (
            <span key={n}>{clockText(n)}</span>
          ))}
        </div>
        <div className="track">
          {free.map(([a, b]) => (
            <button
              key={a}
              type="button"
              aria-label={'Start at ' + clockText(a) + ' for up to one hour'}
              title={clockText(a) + ' – ' + clockText(b) + ' · Select a start time'}
              onClick={(e) => pick(e, a, b)}
              style={{ left: position(a), width: position(from + b - a) }}
            />
          ))}
          {data.bookedSlots.map((s) => (
            <i
              key={s.startTime}
              className="taken"
              style={{
                left: position(minutes(s.startTime)),
                right: 100 - parseFloat(position(minutes(s.endTime))) + '%',
              }}
            />
          ))}
          {valid && (
            <i
              className="chosen"
              style={{
                transform:
                  'translateX(' +
                  position(minutes(start)) +
                  ') scaleX(' +
                  (minutes(end) - minutes(start)) / (to - from) +
                  ')',
              }}
            />
          )}
          {earliest > from && earliest <= to && <b style={{ left: position(earliest - 1) }} />}
        </div>
      </div>
      <div className="schedule-key">
        <span>Free</span>
        <span>Booked</span>
        <span>Selected</span>
        <span>Unavailable</span>
      </div>
      <h3>Choose a free period</h3>
      <div className="free-times">
        {free.length === 0 && <p>No more free time on this date. Try another day.</p>}
        {free.map(([a, b]) => (
          <button
            dir="ltr"
            type="button"
            aria-pressed={valid && minutes(start) >= a && minutes(end) <= b}
            onClick={() => choose(clockText(a), clockText(b))}
            key={a}
          >
            {clockText(a)} – {clockText(b)}
          </button>
        ))}
      </div>
      {!!data.bookedSlots.length && (
        <details>
          <summary>Booked periods ({data.bookedSlots.length})</summary>
          {data.bookedSlots.map((s) => (
            <button
              className="booked-period"
              type="button"
              key={s.startTime}
              disabled={minutes(s.startTime) < earliest}
              onClick={() => choose(s.startTime, s.endTime)}
            >
              <bdi>
                {s.startTime} – {s.endTime}
              </bdi>{' '}
              · {s.status}
            </button>
          ))}
        </details>
      )}
    </>
  )
}

export default function AvailabilityCalendar({ room, user }) {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  // Router updates may be deferred. Keep the inputs synchronous while the URL catches up.
  const [selection, setSelection] = useState(() => ({
    date: params.get('date') ?? campusToday(),
    startTime: params.get('startTime') || '',
    endTime: params.get('endTime') || '',
  }))
  const { date, startTime: start, endTime: end } = selection
  function change(next) {
    setSelection(next)
    setParams(next, { replace: true })
  }
  const { data, error, earliest, retry } = useSchedule(room._id, date)
  const invalid = rangeError(data, start, end, earliest)
  const choose = (startTime, endTime) => change({ date, startTime, endTime })
  function proceed() {
    const context = '?' + new URLSearchParams({ date, startTime: start, endTime: end })
    const path = '/classrooms/' + room._id
    if (!user) navigate('/sign-in', { state: { from: path + context } })
    else navigate(path + '/book' + context)
  }
  return (
    <aside className="sheet schedule">
      <h2>Room availability</h2>
      <p>
        <Clock3 size={16} />
        {data && data.operatingHours.startTime + ' – ' + data.operatingHours.endTime + ' · '}
        {TIME_ZONE_LABEL}
      </p>
      <label htmlFor="availability-date">Date</label>
      <input
        id="availability-date"
        type="date"
        value={date}
        min={campusToday()}
        onChange={(e) => change({ date: e.target.value, startTime: '', endTime: '' })}
      />
      {room.status === 'maintenance' || data?.classroom.status === 'maintenance' ? (
        <Empty icon="maintenance" title="Under maintenance">
          This classroom cannot be booked right now.
        </Empty>
      ) : error ? (
        <Failure message={error} retry={retry} />
      ) : !date ? (
        <p>Choose a date to check availability.</p>
      ) : !data ? (
        <Skeleton count={3} />
      ) : (
        <>
          <Timeline data={data} earliest={earliest} start={start} end={end} choose={choose} />
          <div className="time-fields">
            <label>
              Start time
              <input
                type="time"
                min={data.operatingHours.startTime}
                max={data.operatingHours.endTime}
                value={start}
                onChange={(e) => choose(e.target.value, end)}
              />
            </label>
            <label>
              End time
              <input
                type="time"
                min={start || data.operatingHours.startTime}
                max={data.operatingHours.endTime}
                value={end}
                onChange={(e) => choose(start, e.target.value)}
              />
            </label>
          </div>
          <p role="status" className={invalid && start && end ? 'field-error' : ''}>
            {invalid || start + ' – ' + end + ' · ' + duration(start, end)}
          </p>
          {(!user || user.role === 'instructor') && (
            <button
              type="button"
              className="btn-primary"
              onClick={proceed}
              disabled={!!invalid && invalid !== CONFLICT}
            >
              <CalendarPlus size={18} />
              {!user
                ? 'Sign in to book'
                : invalid === CONFLICT
                  ? 'Request a waitlist place'
                  : 'Book this classroom'}
            </button>
          )}
        </>
      )}
    </aside>
  )
}
