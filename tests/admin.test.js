import test from 'node:test'
import assert from 'node:assert/strict'
import { actionable, activity, dayOffset, within, matches } from '../src/admin/data.js'

test('pending requests expire at the end of the Bahrain session without changing status', () => {
  const b = { date: '2026-12-21T00:00:00Z', startTime: '09:00', endTime: '10:00', status: 'pending' }
  const end = Date.UTC(2026, 11, 21, 10)
  assert.equal(actionable(b, end - 1), true)
  assert.equal(actionable(b, end), false)
  assert.equal(actionable({ ...b, status: 'approved' }, end - 1), false)
  assert.equal(b.status, 'pending')
})
test('activity groups by scheduled day and keeps zero days across year boundaries', () => {
  const rows = ['approved', 'approved', 'rejected', 'pending', 'cancelled'].map((status) => ({
    status,
    date: '2026-12-31T00:00:00Z',
  }))
  assert.deepEqual(activity([...rows, { status: 'pending', date: '2027-01-02' }], 2, '2027-01-01'), [
    { date: '2026-12-31', approved: 2, pending: 1 },
    { date: '2027-01-01', approved: 0, pending: 0 },
  ])
})
test('date range filters include both endpoints and support open ends', () => {
  const date = '2024-02-29T00:00:00Z'
  assert.equal(dayOffset(-1, '2024-03-01'), '2024-02-29')
  assert.ok(within(date, { from: '2024-02-29', to: '2024-02-29' }))
  assert.ok(!within(date, { from: '2024-03-01' }))
  assert.ok(!within(date, { to: '2024-02-28' }))
})
test('directory search handles Arabic, partial matches and unpopulated fields', () => {
  assert.ok(matches(' علي ', undefined, 'علي'))
  assert.ok(matches('Lab', null, 'computer lab'))
  assert.ok(!matches('missing', undefined, 'student'))
})
