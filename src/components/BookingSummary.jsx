import { CalendarDays, Clock3, MapPin, Repeat, Users } from 'lucide-react'
import RoomCover from './RoomCover'
import { duration, weeklyDates, formatDay } from '../utils/bookingTime'
import { TIME_ZONE_LABEL } from '../utils/campusTime'

export default function BookingSummary({ room, form, waitOnly }) {
  const { date, startTime, endTime, repeatWeeks, attendees } = form
  const day =
    date &&
    new Date(date + 'T00:00:00').toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })

  return (
    <aside className="booking-summary card">
      <h2>Booking summary</h2>
      <RoomCover room={room} detail />
      <strong>{room.name}</strong>
      <p>
        <MapPin />
        {room.building}
        {room.floor != null && ' · Floor ' + room.floor}
      </p>
      <p>
        <CalendarDays />
        <span key={day}>{day || 'Select a date'}</span>
      </p>
      <p>
        <Clock3 />
        <span key={startTime + endTime}>
          {startTime || '--:--'} &ndash; {endTime || '--:--'}{' '}
          {duration(startTime, endTime) && ' · ' + duration(startTime, endTime)} ({TIME_ZONE_LABEL})
        </span>
      </p>
      <p>
        <Users />
        {attendees || 0} of {room.capacity} seats ·{' '}
        {Number(attendees) > room.capacity ? 'Over capacity' : room.capacity - Number(attendees) + ' left'}
      </p>
      <div className="capacity-meter" aria-hidden="true">
        <div style={{ width: Math.min(100, (Number(attendees) / room.capacity) * 100) + '%' }} />
      </div>
      <p>
        <Repeat />
        {Number(repeatWeeks) > 1 ? 'Weekly for ' + repeatWeeks + ' weeks' : 'One-time booking'}
      </p>
      {Number(repeatWeeks) > 1 && date && (
        <details>
          <summary>Preview weekly dates</summary>
          <ol>
            {weeklyDates(date, repeatWeeks).map((d) => (
              <li key={d}>{formatDay(d)}</li>
            ))}
          </ol>
          The server checks every week for conflicts.
        </details>
      )}
      <small>
        {waitOnly
          ? 'A waitlist place does not reserve the room.'
          : 'Your request goes to an admin for approval.'}
      </small>
    </aside>
  )
}
