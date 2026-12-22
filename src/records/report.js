import { campusToday } from '../utils/campusTime.js'
import { formatDay } from '../utils/bookingTime.js'
export const statuses = ['present', 'late', 'absent']
export function range(period, start, end, today = campusToday()) {
  const day = new Date(today)
  if (period === 'today') return [today, today]
  if (period === 'month') return [today.slice(0, 7) + '-01', today]
  if (period === 'week') {
    day.setUTCDate(day.getUTCDate() - day.getUTCDay())
    return [day.toISOString().slice(0, 10), today]
  }
  return period === 'custom' ? [start, end] : ['', '']
}
export function context(s) {
  return s.title || 'Class roll'
}
export function prepare(data) {
  return data
    .map((s) => {
      const rows = s.rows.map((row) =>
        row.name ? row : { ...row, name: 'Former user - ' + row.student.slice(-6) },
      )
      return { ...s, rows, date: s.date.slice(0, 10), lookup: new Map(rows.map((row) => [row.student, row])) }
    })
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        (b.start || '').localeCompare(a.start || '') ||
        b.id.localeCompare(a.id),
    )
}
export function peopleFor(course, sessions) {
  const people = new Map((course?.students || []).map((u) => [u._id, u.username]))
  for (const s of sessions)
    for (const r of s.rows)
      if (!people.has(r.student)) people.set(r.student, r.name || 'Former user · ' + r.student.slice(-6))
  return [...people].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
}
export function totals(rows) {
  const values = { all: rows.length, present: 0, late: 0, absent: 0 }
  for (const row of rows) if (statuses.includes(row.status)) values[row.status]++
  return values
}
export function detail(s, r) {
  return [formatDay(s.date), context(s), r.status, r.notes].filter(Boolean).join(' · ')
}
export function csvField(value) {
  const text = String(value ?? '')
  return '"' + (/^[\s\uFEFF]*[=+@\-\t\r\n]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"'
}
export function download(course, view, sessions, entries, people, match, period) {
  const title = course.code + ' · ' + course.name
  const data = [[title, period, 'Bahrain time']]
  if (view === 'matrix') {
    data.push(['Student', ...sessions.map((s) => s.date + ' ' + context(s) + ' ' + s.id)])
    for (const person of people)
      data.push([
        person.name,
        ...sessions.map((s) => {
          const r = s.lookup.get(person.id)
          return r ? (match(r) ? r.status : 'Filtered') : 'No record'
        }),
      ])
  } else {
    data.push(['Student', 'Date', 'Session', 'Status', 'Notes'])
    for (const { session: s, row: r } of entries) data.push([r.name, s.date, context(s), r.status, r.notes])
  }
  const url = URL.createObjectURL(
    new Blob(['\uFEFF' + data.map((line) => line.map(csvField).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'attendance-' + view + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
