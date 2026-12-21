import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader, Status } from '../components/Workspace'
import { getAttendance, updateAttendance, deleteAttendance } from '../services/attendanceService'
import { localTime } from '../utils/campusTime'
import { formatDay } from '../utils/bookingTime'
import { Records, Metrics, Filters, Table, Person, Sheet } from './ui'
import { distinct, within, matches } from './data'
const statuses = ['present', 'late', 'absent']
const person = (r) => r.student || r.user
function Edit({ record: r, close, update, remove }) {
  const [status, set] = useState(r.status),
    [notes, note] = useState(r.notes || ''),
    [confirm, ask] = useState(false)
  const dirty = status !== r.status || notes !== (r.notes || '')
  return (
    <Sheet
      title="Correct attendance"
      dirty={dirty}
      disabled={!dirty}
      close={close}
      label="Save correction"
      success="Attendance updated."
      save={async () => update(await updateAttendance(r._id, { status, notes }))}
      actions={
        <button type="button" className="btn-danger" onClick={() => ask(true)}>
          Delete
        </button>
      }
    >
      <Person user={person(r)} detail={r.classroom?.name} />
      <p>
        {formatDay(r.date)} · {r.method} · {localTime(r.checkInTime)}
      </p>
      <div>
        Current status <Status value={r.status} />
      </div>
      <label>
        New status
        <select value={status} onChange={(e) => set(e.target.value)}>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Notes
        <textarea maxLength={200} value={notes} onChange={(e) => note(e.target.value)} />
      </label>
      <small>
        Marked by {r.markedBy?.username || '—'} · {dirty ? 'Unsaved changes' : 'No changes'}
      </small>
      {confirm && (
        <Sheet
          confirm
          danger
          close={() => ask(false)}
          title="Delete attendance record?"
          label="Delete permanently"
          success="Attendance deleted."
          save={async () => {
            await deleteAttendance(r._id)
            remove()
            close()
          }}
        >
          <p>
            Remove the record for {person(r)?.username} at {r.classroom?.name} on {formatDay(r.date)}? This
            cannot be undone.
          </p>
        </Sheet>
      )}
    </Sheet>
  )
}
export default function Attendance() {
  const [f, filter] = useState({})
  return (
    <main className="ad">
      <PageHeader
        title="Attendance Records"
        description="Review check-ins and correct attendance in Bahrain time."
      />
      <Records load={getAttendance}>
        {(rows, set) => {
          const base = rows.filter(
            (r) =>
              within(r.date, f) &&
              matches(f.q, person(r)?.username) &&
              (!f.room || r.classroom?.name === f.room) &&
              (!f.method || r.method === f.method),
          )
          const visible = base.filter((r) => !f.status || r.status === f.status)
          const count = (s) => base.filter((r) => r.status === s).length
          return (
            <>
              <Metrics
                items={[
                  ['Records', base.length, null, null, () => filter({ ...f, status: '' }), !f.status],
                  ...statuses.map((s) => [
                    s,
                    count(s),
                    null,
                    null,
                    () => filter({ ...f, status: s }),
                    s === f.status,
                  ]),
                  [
                    'Attendance',
                    base.length
                      ? Math.round((100 * (count('present') + count('late'))) / base.length) + '%'
                      : '—',
                    'Includes late arrivals',
                  ],
                ]}
              />
              <Filters
                value={f}
                onChange={filter}
                placeholder="Find a student"
                dates
                options={[
                  ['room', 'All rooms', distinct(rows.map((r) => r.classroom?.name))],
                  ['method', 'All methods', distinct(rows.map((r) => r.method))],
                  ['status', 'All statuses', statuses],
                ]}
              />
              <AttendanceTable
                visible={visible}
                update={(record, saved) =>
                  set(saved ? rows.map((r) => (r === record ? saved : r)) : rows.filter((r) => r !== record))
                }
                f={f}
                hasData={!!rows.length}
              />
            </>
          )
        }}
      </Records>
    </main>
  )
}
export function AttendanceTable({ visible, update, f = {}, hasData = true, session = false }) {
  const [record, edit] = useState(null)
  return (
    <>
      <Table
        rows={visible}
        label="attendance records"
        empty={
          !hasData
            ? 'No attendance recorded'
            : f.from && f.from === f.to
              ? 'No records for this day'
              : 'No matching records'
        }
        columns={[
          ['Date', (r) => formatDay(r.date), (r) => r.date],
          ['Student', (r) => <Person user={person(r)} />, (r) => person(r)?.username],
          ...(session
            ? [['Email', (r) => person(r)?.email]]
            : [
                [
                  'Classroom',
                  (r) => (
                    <>
                      {r.classroom?.name}
                      <small>
                        {r.booking && (
                          <Link to={'/attendance/session/' + r.booking._id}>
                            {r.booking.startTime} – {r.booking.endTime}
                          </Link>
                        )}
                      </small>
                    </>
                  ),
                  (r) => r.classroom?.name,
                ],
              ]),
          ['Status', (r) => <Status value={r.status} />, (r) => r.status],
          [
            'Check-in',
            (r) => (
              <>
                {localTime(r.checkInTime)}
                <small>{r.method}</small>
              </>
            ),
            (r) => r.checkInTime,
          ],
          [
            'Notes',
            (r) => (
              <>
                <span className="ad-clamp">{r.notes || '—'}</span>
                <small>{r.markedBy?.username}</small>
              </>
            ),
          ],
          ['Action', (r) => <button onClick={() => edit(r)}>Edit</button>],
        ]}
      />
      {record && (
        <Edit
          record={record}
          close={() => edit(null)}
          update={(updated) => update(record, updated)}
          remove={() => update(record, null)}
        />
      )}
    </>
  )
}
