import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Clock3, Send, CalendarCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { getClassroom } from '../services/classroomService'
import { createBooking } from '../services/bookingService'
import { createNewWaitlistEntry } from '../services/waitlistService'
import { TIME_ZONE_LABEL, campusToday, campusNow, campusTimestamp } from '../utils/campusTime'
import { rangeError, CONFLICT } from '../utils/bookingTime'
import { bookingOptions } from '../utils/bookingSlots'
import { useSchedule } from '../utils/useSchedule'
import { loadPageData } from '../utils/requestControl'
import { Failure, PageHeader, Skeleton } from '../components/Workspace'
import BookingSummary from '../components/BookingSummary'

function Receipt({ status, room, form }) {
  const pending = status === 'pending'
  return (
    <section className="sheet receipt" role="status">
      <div className="receipt-arch">
        <CalendarCheck size={42} />
      </div>
      <h1>
        {pending
          ? 'Booking request submitted'
          : status === 'approved'
            ? 'Booking approved'
            : 'Booking request received'}
      </h1>
      <p>{pending ? 'Your request is awaiting approval.' : 'Check My Bookings for the latest status.'}</p>
      <strong>
        {room.name} · {form.date} ·{' '}
        <bdi>
          {form.startTime} – {form.endTime}
        </bdi>
      </strong>
      <div className="actions">
        <Link className="btn btn-primary" to="/my-bookings">
          View my bookings
        </Link>
        <Link className="btn" to="/classrooms">
          Browse classrooms
        </Link>
        <Link to="/dashboard">Dashboard</Link>
      </div>
    </section>
  )
}

export default function BookClassroomPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [retry, reload] = useState(0)
  const [roomError, setRoomError] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [saving, setSaving] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const lock = useRef(false)
  const [form, setForm] = useState({
    date: params.get('date') || campusToday(),
    startTime: params.get('startTime') || '',
    endTime: params.get('endTime') || '',
    purpose: '',
    attendees: '',
    repeatWeeks: '1',
  })
  const { date, startTime, endTime, purpose, attendees, repeatWeeks } = form
  const canCheck = date && date >= campusToday() && room?.status !== 'maintenance'
  const { data, earliest, error: hoursError, retry: check } = useSchedule(
    id, canCheck ? date : '', Number(repeatWeeks),
  )
  useEffect(
    () =>
      loadPageData(() => getClassroom(id), {
        onData: setRoom,
        setError: setRoomError,
        fallback: 'Could not load the classroom.',
      }),
    [id, retry],
  )

  if (roomError)
    return (
      <main>
        <Failure message={roomError} retry={() => reload(retry + 1)} />
      </main>
    )
  if (!room)
    return (
      <main>
        <Skeleton type="detail" count={2} />
      </main>
    )
  if (result)
    return (
      <main>
        <Receipt room={room} status={result.status} form={form} />
      </main>
    )
  const maintenance = room.status === 'maintenance' || data?.classroom.status === 'maintenance'
  const { starts, ends } = bookingOptions(data?.freeSlots || [], earliest, startTime, endTime)
  const invalid = {
    date: !date || date < campusToday() ? 'Select today or a future date.' : '',
    startTime:
      !startTime || !(campusTimestamp(date, startTime) > campusNow().getTime())
        ? 'Select a future start time.'
        : '',
    endTime: rangeError(data, startTime, endTime, earliest),
    purpose: purpose.trim() ? '' : 'Tell us how you will use the room.',
    attendees:
      Number.isInteger(+attendees) && +attendees > 0 && +attendees <= room.capacity
        ? ''
        : 'Enter 1 to ' + room.capacity + ' attendees.',
  }
  const waitOnly = invalid.endTime === CONFLICT && repeatWeeks === '1'
  const canSubmit = room.status === 'active' && data?.classroom.status === 'active' &&
    !invalid.date && !invalid.startTime &&
    (waitOnly || (!invalid.endTime && ends.includes(endTime)))
  function change(e) {
    const { name, value } = e.target
    const next = { ...form, [name]: value }
    if (name === 'date' || name === 'repeatWeeks') {
      next.startTime = ''
      next.endTime = ''
    }
    if (name === 'startTime') next.endTime = ''
    setForm(next)
    setError('')
  }
  async function submit(event) {
    event.preventDefault()
    if (lock.current || !canSubmit) return
    setAttempted(true)
    const field = Object.keys(invalid).find((k) => invalid[k] && !(waitOnly && k === 'endTime'))
    if (field) return document.getElementById(field)?.focus()
    lock.current = true
    setSaving(true)
    setError('')
    const body = { classroom: id, date, startTime, endTime, purpose: purpose.trim(), attendees: +attendees }
    try {
      if (waitOnly) {
        const entry = await createNewWaitlistEntry(body)
        toast.success('You are number ' + entry.position + ' on the waitlist.')
        navigate('/my-bookings')
      } else {
        const created = await createBooking({ ...body, repeatWeeks: +repeatWeeks })
        setResult(created)
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit. Try again.')
      if (!waitOnly && err.response?.status === 409) {
        // Keep a contested one-time slot so the refreshed schedule can offer the waitlist.
        if (repeatWeeks !== '1' || !err.response.data?.conflict) {
          setForm({ ...form, startTime: '', endTime: '' })
        }
        check()
      }
    } finally {
      setSaving(false)
      lock.current = false
    }
  }
  function field(name, label, type, extra = {}) {
    const issue = (attempted || (name === 'attendees' && attendees)) && invalid[name]
    return (
      <div>
        <label htmlFor={name}>{label}</label>
        <input
          id={name}
          name={name}
          value={form[name]}
          onChange={change}
          type={type}
          required
          disabled={saving || maintenance}
          aria-invalid={!!issue}
          aria-describedby={issue ? name + '-error' : undefined}
          {...extra}
        />
        {issue && (
          <small className="field-error" id={name + '-error'} role="alert">
            {issue}
          </small>
        )}
      </div>
    )
  }
  function timeField(name, label, options) {
    const selected = form[name]
    const taken = waitOnly && !options.includes(selected)
    return (
      <div>
        <label htmlFor={name}>{label}</label>
        <select
          id={name}
          name={name}
          value={taken || options.includes(selected) ? selected : ''}
          onChange={change}
          required
          disabled={saving || maintenance || !options.length}
        >
          <option value="">Select {label.toLowerCase()}</option>
          {taken && <option value={selected} disabled>{selected} (taken)</option>}
          {options.map((time) => <option key={time}>{time}</option>)}
        </select>
      </div>
    )
  }
  return (
    <main className="booking-page">
      <Link to={'/classrooms/' + id + '?' + new URLSearchParams({ date, startTime, endTime })}>
        Back to classroom
      </Link>
      <PageHeader
        title={'Book ' + room.name}
        description="Choose your session details and submit a request for approval."
      />
      {hoursError && <Failure message={hoursError} retry={check} />}
      <div className="booking-layout">
        <form onSubmit={submit} noValidate>
          {field('date', 'Date', 'date', { min: campusToday() })}
          {timeField('startTime', 'Start time', starts)}
          {timeField('endTime', 'End time', ends)}
          {field('purpose', 'Purpose', 'text', { placeholder: 'e.g. Design workshop' })}
          {field('attendees', 'Attendees', 'number', {
            min: 1,
            max: room.capacity,
            placeholder: 'Up to ' + room.capacity,
          })}
          <div>
            <label htmlFor="repeatWeeks">Repeat</label>
            <select
              id="repeatWeeks"
              name="repeatWeeks"
              value={repeatWeeks}
              onChange={change}
              disabled={saving || maintenance}
            >
              <option value="1">Does not repeat</option>
              {Array.from({ length: 11 }, (_, i) => (
                <option key={i} value={i + 2}>
                  Weekly for {i + 2} weeks
                </option>
              ))}
            </select>
          </div>
          <p className="hours">
            <Clock3 size={17} />
            {data && data.operatingHours.startTime + ' – ' + data.operatingHours.endTime + ' · '}
            {TIME_ZONE_LABEL}
          </p>
          {maintenance && <p className="error">This classroom is under maintenance.</p>}
          {canCheck && !data && !hoursError && <p role="status">Checking availability…</p>}
          {waitOnly ? (
            <p role="status">This time is taken. Join the waitlist or choose a different time.</p>
          ) : data && !maintenance && !starts.length && (
            <p role="status">
              {repeatWeeks === '1' ? 'No available times on this date.' : 'No times available across all selected weeks.'}
            </p>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" disabled={saving || !canSubmit}>
            <Send size={17} />
            {saving ? 'Submitting…' : waitOnly ? 'Join the waitlist' : 'Submit booking request'}
          </button>
        </form>
        <BookingSummary room={room} form={form} waitOnly={waitOnly} />
      </div>
    </main>
  )
}
