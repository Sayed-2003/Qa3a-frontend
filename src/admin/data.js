import { bookingState, campusToday } from '../utils/campusTime.js'
export const matches = (query, ...values) =>
  values
    .join(' ')
    .toLowerCase()
    .includes((query || '').toLowerCase().trim())
export const within = (date, { from, to }) =>
  (!from || date.slice(0, 10) >= from) && (!to || date.slice(0, 10) <= to)
export const distinct = (values) => [...new Set(values.filter(Boolean))].sort()
export const actionable = (booking, now) =>
  booking.status === 'pending' && bookingState(booking, now) !== 'Completed'
export const dayOffset = (days, to = campusToday()) =>
  new Date(Date.parse(to) + days * 86400000).toISOString().slice(0, 10)
export function activity(bookings, days, today = campusToday()) {
  const points = Array.from({ length: days }, (_, i) => ({
    date: dayOffset(i - days + 1, today),
    approved: 0,
    pending: 0,
  }))
  const lookup = new Map(points.map((p) => [p.date, p]))
  for (const b of bookings) {
    const p = lookup.get(b.date.slice(0, 10))
    if (p && (b.status === 'approved' || b.status === 'pending')) p[b.status]++
  }
  return points
}
