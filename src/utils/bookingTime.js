export function minutes(time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
}

export function clockText(value) {
  return [Math.floor(value / 60), value % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

export function duration(start, end) {
  const length = minutes(end) - minutes(start)
  if (!(length > 0)) return ''
  return [length >= 60 && Math.floor(length / 60) + ' hr', length % 60 && (length % 60) + ' min']
    .filter(Boolean)
    .join(' ')
}

export function weeklyDates(date, count) {
  if (!date || !Number.isFinite(Date.parse(date))) return []
  return Array.from({ length: Number(count) }, (_, i) =>
    new Date(Date.parse(date) + i * 604800000).toISOString().slice(0, 10),
  )
}

export function formatDay(value) {
  return new Date(value).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export const CONFLICT = 'This time overlaps an unavailable period.'

export function rangeError(data, startTime, endTime, earliest = 0) {
  const from = minutes(startTime),
    to = minutes(endTime)
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 'Choose both start and end times.'
  if (from >= to) return 'End time must be after start time.'
  if (from < earliest) return 'Choose a future start time.'
  if (!data) return 'Check the schedule before booking.'
  if (data.classroom.status !== 'active') return 'This classroom is under maintenance.'
  const { startTime: opening, endTime: closing } = data.operatingHours
  if (startTime < opening || endTime > closing)
    return 'Choose a time between ' + opening + ' and ' + closing + '.'
  if (!data.freeSlots.some((slot) => slot.startTime <= startTime && endTime <= slot.endTime)) return CONFLICT
  return ''
}
