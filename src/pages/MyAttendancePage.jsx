import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Empty, Failure, PageHeader, Skeleton, Status } from '../components/Workspace'
import { getMyAttendance } from '../services/attendanceService'
import { loadPageData } from '../utils/requestControl'
import { formatDay } from '../utils/bookingTime'
import { totals, statuses } from '../records/report'

export default function MyAttendancePage() {
  const [records, setRecords] = useState(null)
  const [error, setError] = useState('')
  const [attempt, retry] = useState(0)
  const [course, select] = useState('')
  useEffect(
    () =>
      loadPageData(getMyAttendance, {
        onData: setRecords,
        setError,
        fallback: 'Unable to load your attendance.',
      }),
    [attempt],
  )

  const classes = new Map()
  for (const r of records || []) if (!classes.has(r.course)) classes.set(r.course, r.className)
  const rows = records?.filter((r) => !course || r.course === course) || []
  const counts = totals(rows)
  return (
    <main className="ledger records">
      <PageHeader title="My Attendance" description="Your attendance as recorded by your instructors.">
        <Link className="btn" to="/classes">
          My Classes
        </Link>
      </PageHeader>
      {error ? (
        <Failure
          message={error}
          retry={() => {
            setError('')
            retry(attempt + 1)
          }}
        />
      ) : !records ? (
        <Skeleton />
      ) : !records.length ? (
        <Empty icon="records" title="No attendance yet">
          Saved class marks will appear here.
        </Empty>
      ) : (
        <>
          <div className="refine">
            <label>
              Class
              <select value={course} onChange={(e) => select(e.target.value)}>
                <option value="">All classes</option>
                {[...classes].map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="record-count" role="status">
            <strong>{counts.all} recorded sessions</strong>
            {statuses.map((s) => (
              <span key={s} className={'status-tag status-' + s}>
                {s} · {counts[s]}
              </span>
            ))}
          </p>
          <table className="responsive-data">
            <thead>
              <tr>
                <th>Date</th>
                <th>Class</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id}>
                  <td data-label="Date">{formatDay(r.date)}</td>
                  <td data-label="Class">{r.className}</td>
                  <td data-label="Status">
                    <Status value={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  )
}
