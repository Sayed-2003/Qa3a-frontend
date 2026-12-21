const TIME_ZONE = import.meta.env?.VITE_TIME_ZONE || 'Asia/Bahrain'

const TIME_ZONE_LABEL = TIME_ZONE === 'Asia/Bahrain' ? 'Bahrain time' : TIME_ZONE

const formatter = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

function campusNow() {
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date()).map((onePart) => [onePart.type, onePart.value]),
  )
  return new Date(
    Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    ),
  )
}

function campusToday() {
  return campusNow().toISOString().slice(0, 10)
}

function campusNowMinutes() {
  const now = campusNow()
  return now.getUTCHours() * 60 + now.getUTCMinutes()
}

function campusTimestamp(date, time) {
  return Date.parse(`${date.slice(0, 10)}T${time}:00Z`)
}

export { TIME_ZONE_LABEL, campusNow, campusToday, campusNowMinutes, campusTimestamp }

export function localTime(value) {
  return value
    ? new Date(value).toLocaleTimeString('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' })
    : '—'
}
export function dayKey(value) {
  return new Date(value).toLocaleDateString('sv-SE', { timeZone: TIME_ZONE })
}
export function bookingState(booking, now = campusNow().getTime()) {
  if (campusTimestamp(booking.date, booking.endTime) <= now) return 'Completed'
  return campusTimestamp(booking.date, booking.startTime) <= now ? 'In progress' : 'Upcoming'
}
