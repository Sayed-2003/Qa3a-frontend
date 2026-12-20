import { CalendarDays, Clock3, MapPin, Repeat, Users } from 'lucide-react'
import { TIME_ZONE_LABEL } from '../utils/campusTime'

export default function BookingSummary({ room, form }) {
  const { date, startTime, endTime, repeatWeeks, attendees } = form
  const day = date && new Date(date + 'T00:00:00').toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  })

  return (
    <aside className="booking-summary card">
      <h2>Booking summary</h2>
      <strong>{room.name}</strong>
      <p><MapPin />{room.building}</p>
      <p><CalendarDays /><span key={day}>{day || 'Select a date'}</span></p>
      <p><Clock3 /><span key={startTime + endTime}>
        {startTime || '--:--'} &ndash; {endTime || '--:--'} ({TIME_ZONE_LABEL})
      </span></p>
      <p><Users />{attendees || 0} of {room.capacity} seats</p>
      <div className="capacity-meter" aria-hidden="true">
        <div style={{ width: Math.min(100, (Number(attendees) / room.capacity) * 100) + '%' }} />
      </div>
      <p><Repeat />{Number(repeatWeeks) > 1 ? 'Weekly for ' + repeatWeeks + ' weeks' : 'One-time booking'}</p>
      <small>Your request goes to an admin for approval.</small>
    </aside>
  )
}
