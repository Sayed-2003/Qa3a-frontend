import test from 'node:test'
import assert from 'node:assert/strict'
import { prepare, range, totals, peopleFor, csvField } from './report.js'

test('keep previous participants, never infer absences for new members', () => {
  const course = { students: [{ _id: 'new', username: 'Joined later' }] }
  const sessions = prepare([
    { id: 'a', date: '2026-11-01', rows: [{ student: 'old', name: 'Withdrawn', status: 'absent' }] },
  ])
  assert.equal(peopleFor(course, sessions).length, 2)
  assert.equal(sessions[0].lookup.has('new'), false)
  assert.equal(totals(sessions[0].rows).absent, 1)
})
test('week starts on Sunday and can cross a year boundary', () => {
  assert.deepEqual(range('week', '', '', '2027-01-02'), ['2026-12-27', '2027-01-02'])
  assert.deepEqual(range('month', '', '', '2027-01-02'), ['2027-01-01', '2027-01-02'])
})
test('spreadsheet fields quote commas, line breaks and formula prefixes', () => {
  for (const value of ['=1', ' -5', '@student', '+42', '\tname']) assert.equal(csvField(value)[1], "'")
  assert.equal(csvField('Name, "test"\nnext'), '"Name, ""test""\nnext"')
})
