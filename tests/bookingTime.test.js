import test from 'node:test'
import assert from 'node:assert/strict'
import { duration, minutes, rangeError, weeklyDates, CONFLICT } from '../src/utils/bookingTime.js'
import { bookingState, dayKey, campusTimestamp } from '../src/utils/campusTime.js'

const hours = { startTime: '08:00', endTime: '22:00' }
const day = {
  classroom: { status: 'active' },
  operatingHours: hours,
  freeSlots: [
    { startTime: '08:00', endTime: '11:00' },
    { startTime: '13:00', endTime: '22:00' },
  ],
}

test('a request must fit inside one available period including its boundaries', () => {
  assert.equal(rangeError(day, '08:00', '11:00'), '')
  assert.equal(rangeError(day, '13:00', '22:00'), '')
  assert.equal(rangeError(day, '10:30', '13:30'), CONFLICT)
  assert.equal(rangeError(day, '11:00', '11:01'), CONFLICT)
  assert.match(rangeError(day, '08:00', '09:00', 481), /future/)
  assert.match(rangeError(day, '07:59', '08:30'), /08:00/)
  assert.match(rangeError(day, '21:00', '22:01'), /22:00/)
  assert.match(rangeError({ ...day, classroom: { status: 'maintenance' } }, '09:00', '10:00'), /maintenance/)
})

test('missing data and invalid inputs never count as availability', () => {
  assert.ok(rangeError(null, '10:00', '10:15'))
  for (const invalid of ['', '24:00', '12:60', '10:00', '08:35']) assert.ok(rangeError(day, '10:00', invalid))
  assert.ok(Number.isNaN(minutes('9:4')))
  assert.equal(duration('09:30', '11:00'), '1 hr 30 min')
})

test('weekly dates cross year boundaries without shifting the requested day', () => {
  assert.deepEqual(weeklyDates('2026-12-28', 3), ['2026-12-28', '2027-01-04', '2027-01-11'])
  assert.deepEqual(weeklyDates('', 2), [])
})

test('campus days and booking periods are independent of approval status', () => {
  const request = {
    status: 'pending',
    date: '2026-03-01T00:00:00.000Z',
    startTime: '09:15',
    endTime: '10:15',
  }
  const at = (time) => bookingState(request, campusTimestamp(request.date, time))
  assert.equal(at('09:14'), 'Upcoming')
  assert.equal(at('09:15'), 'In progress')
  assert.equal(at('10:15'), 'Completed')
  assert.equal(request.status, 'pending')
  assert.equal(dayKey('2026-02-28T21:01:00Z'), '2026-03-01')
})
