import { useState, useEffect } from 'react'
import { Status } from '../components/Workspace'
import RoomCover from '../components/RoomCover'
import { Person, Sheet } from './ui'
import { bookingState, campusTimestamp } from '../utils/campusTime'
import { approveBooking, rejectBooking, approveSeries } from '../services/bookingService'
import { getAvailability } from '../services/classroomService'
import { actionable } from './data'

export default function Review({ booking: b, close, reload }) {
  const [note, set] = useState(''),
    [decision, decide] = useState(''),
    [availability, show] = useState('Checking availability…')
  const room = b.classroom,
    date = b.date.slice(0, 10)
  useEffect(() => {
    if (!room) return
    let live = true
    getAvailability(room._id, date)
      .then((data) => {
        const overlaps = data.bookedSlots.filter(
          (s) => s.bookingId !== b._id && s.startTime < b.endTime && s.endTime > b.startTime,
        )
        if (live)
          show(
            overlaps.length
              ? 'Overlapping bookings: ' +
                  overlaps.map((s) => s.startTime + '–' + s.endTime + ' (' + s.status + ')').join(', ')
              : 'No other overlapping bookings returned for this time.',
          )
      })
      .catch(() => {
        if (live) show('Availability could not be verified.')
      })
    return () => {
      live = false
    }
  }, [b, room, date])
  const reject = decision === 'Reject',
    series = decision === 'Approve all weeks'
  const [stale, markStale] = useState(false)
  async function save() {
    if (!reject && !actionable(b))
      throw Error('This booking has ended. Refresh to review the current status.')
    await (series
      ? approveSeries(b.seriesId, note)
      : reject
        ? rejectBooking(b._id, note)
        : approveBooking(b._id, note))
    window.dispatchEvent(new Event('bookings-changed'))
    close()
    reload()
  }
  return (
    <Sheet
      title="Booking review"
      close={close}
      dirty={!!note}
      actions={
        b.status === 'pending' && (
          <>
            <button type="button" className="btn-danger" onClick={() => decide('Reject')}>
              Reject
            </button>
            {actionable(b) && (
              <>
                {b.seriesId && (
                  <button type="button" onClick={() => decide('Approve all weeks')}>
                    Approve all weeks
                  </button>
                )}
                <button type="button" className="btn-primary" onClick={() => decide('Approve')}>
                  Approve
                </button>
              </>
            )}
          </>
        )
      }
    >
      <Person user={b.user} detail={b.user?.email} />
      <div className="ad-line">
        <Status value={b.status} />
        {bookingState(b)} {b.seriesId && ' · Weekly'}
      </div>
      {room ? (
        <>
          <RoomCover room={room} />
          <strong>
            {room.name} · {room.building} {room.floor != null && ' · Floor ' + room.floor}
          </strong>
          <label>
            {b.attendees} attendees / {room.capacity} seats
            <progress value={b.attendees} max={room.capacity} />
          </label>
          <small>{availability}</small>
        </>
      ) : (
        <p>Classroom details unavailable.</p>
      )}
      <h3>
        {date} · {b.startTime} – {b.endTime}
      </h3>
      <small>
        {(campusTimestamp(date, b.endTime) - campusTimestamp(date, b.startTime)) / 60000} minutes · Bahrain
        time
      </small>
      <p>{b.purpose}</p>
      {b.status === 'pending' ? (
        <label>
          Note to requester (optional)
          <textarea value={note} onChange={(e) => set(e.target.value)} />
        </label>
      ) : (
        <p>{b.adminNote || 'No administrator note.'}</p>
      )}
      {decision && (
        <Sheet
          confirm
          title={decision + '?'}
          label={decision}
          danger={reject}
          close={() => decide('')}
          save={save}
          success={reject ? 'Request rejected.' : 'Approval saved.'}
          failed={() => markStale(true)}
          actions={
            stale && (
              <button
                type="button"
                onClick={() => {
                  close()
                  reload()
                }}
              >
                Refresh list
              </button>
            )
          }
        >
          <p>
            {series
              ? 'Approve all remaining pending weeks in this series'
              : decision + ' the request for ' + date + ' at ' + b.startTime}{' '}
            · {room?.name} · {b.user?.username}
          </p>
          {note && <p>{note}</p>}
        </Sheet>
      )}
    </Sheet>
  )
}
