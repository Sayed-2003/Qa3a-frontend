import { loadPageData } from '../utils/requestControl'
import { Empty, PageHeader, Skeleton, Failure } from '../components/Workspace'
import { localTime } from '../utils/campusTime'
import { formatDay } from '../utils/bookingTime'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { deleteAttendance, getAttendance, updateAttendance } from '../services/attendanceService'
import { getClassrooms } from '../services/classroomService'

const STATUSES = ['present', 'late', 'absent']

function getErrorMessage(err, fallback) {
  return err?.response?.data?.message || fallback
}

function AttendanceRow({ record, isAdmin, onUpdate, onDelete }) {
  const [notes, setNotes] = useState(record.notes || '')
  const [saving, setSaving] = useState(false)

  async function save(data) {
    setSaving(true)
    await onUpdate(record._id, data)
    setSaving(false)
  }

  const person = record.student || record.user

  return (
    <tr>
      <td data-label="Date">{formatDay(record.date)}</td>
      <td data-label="Student">{person?.username || '-'}</td>
      <td data-label="Classroom">{record.classroom?.name || '-'}</td>
      <td data-label="Session">
        {record.booking ? `${record.booking.startTime} - ${record.booking.endTime}` : '-'}
      </td>
      <td data-label="Status">
        <select
          aria-label={`Status for ${person?.username || 'record'}`}
          value={record.status}
          disabled={saving}
          onChange={(event) => save({ status: event.target.value })}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </td>
      <td data-label="Checked in">
        {localTime(record.checkInTime)} ({record.method})
      </td>
      <td data-label="Notes">
        <input
          type="text"
          aria-label={`Notes for ${person?.username || 'record'}`}
          maxLength={200}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
        <button type="button" disabled={saving} onClick={() => save({ notes })}>
          Save
        </button>
      </td>
      <td data-label="Marked by">{record.markedBy?.username || '-'}</td>
      {isAdmin && (
        <td data-label="Delete">
          <button type="button" className="btn-danger" disabled={saving} onClick={() => onDelete(record)}>
            Delete
          </button>
        </td>
      )}
    </tr>
  )
}

function AttendancePage({ user }) {
  const [records, setRecords] = useState([])
  const [classrooms, setClassrooms] = useState([])
  const [filters, setFilters] = useState({ classroom: '', date: '', status: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const isAdmin = user.role === 'admin'

  const [actionError, setActionError] = useState('')
  const [roomError, setRoomError] = useState('')

  useEffect(() => {
    return loadPageData(getClassrooms, {
      onData: setClassrooms,
      setError: setRoomError,
      fallback: 'Unable to load classrooms.',
    })
  }, [])

  useEffect(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
    return loadPageData(() => getAttendance(params), {
      onData: setRecords,
      setError,
      setLoading,
      fallback: 'Unable to load attendance.',
    })
  }, [filters])

  function handleFilterChange(event) {
    setActionError('')
    setError('')
    setLoading(true)
    setFilters({ ...filters, [event.target.name]: event.target.value })
  }

  async function handleUpdate(id, data) {
    setActionError('')
    setError('')
    try {
      const updated = await updateAttendance(id, data)
      setRecords((current) =>
        current
          .map((record) => (record._id === id ? updated : record))
          .filter((record) => !filters.status || record.status === filters.status),
      )
      toast.success(data.status ? 'Attendance status updated.' : 'Attendance notes saved.')
    } catch (err) {
      const message = getErrorMessage(err, 'Unable to update the attendance.')
      setActionError(message)
    }
  }

  async function handleDelete(record) {
    const person = record.student || record.user
    if (!window.confirm(`Delete the attendance of ${person?.username || 'this user'}?`)) return

    setActionError('')
    setError('')
    try {
      await deleteAttendance(record._id)
      setRecords((current) => current.filter((item) => item._id !== record._id))
      toast.success('Attendance record deleted.')
    } catch (err) {
      const message = getErrorMessage(err, 'Unable to delete the attendance.')
      setActionError(message)
    }
  }

  const filtered = Object.values(filters).some(Boolean)
  function reset() {
    setError('')
    setLoading(true)
    setFilters({ classroom: '', date: '', status: '' })
  }
  return (
    <main className="ledger records">
      <PageHeader
        title="Attendance Records"
        description="Review recorded attendance and update individual entries in Bahrain time."
      />
      <div className="refine">
        <label>
          Classroom
          <select id="classroom" name="classroom" value={filters.classroom} onChange={handleFilterChange}>
            <option value="">All classrooms</option>
            {classrooms.map((room) => (
              <option key={room._id} value={room._id}>
                {room.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input type="date" id="date" name="date" value={filters.date} onChange={handleFilterChange} />
        </label>
        <label>
          Status
          <select id="status" name="status" value={filters.status} onChange={handleFilterChange}>
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>
        <button onClick={reset} disabled={!filtered}>
          Reset
        </button>
      </div>
      {(roomError || actionError) && (
        <p role="alert" className="error">
          {roomError || actionError}
        </p>
      )}
      {error ? (
        <Failure message={error} retry={() => setFilters({ ...filters })} />
      ) : loading ? (
        <Skeleton />
      ) : !records.length ? (
        <Empty
          icon="records"
          title={filtered ? 'No matching records' : 'No attendance recorded'}
          action={filtered && <button onClick={reset}>Clear filters</button>}
        >
          {filtered
            ? 'Try another classroom, date or status.'
            : 'Student check-ins and manually marked attendance will appear here.'}
        </Empty>
      ) : (
        <>
          <p role="status" className="record-count">
            <strong>{records.length} records</strong>
            {STATUSES.map((s) => (
              <span key={s} className={'status-tag status-' + s}>
                {s} · {records.filter((r) => r.status === s).length}
              </span>
            ))}
          </p>
          <table className="responsive-data">
            <thead>
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Classroom</th>
                <th>Time</th>
                <th>Status</th>
                <th>Checked in</th>
                <th>Notes</th>
                <th>Marked by</th>
                {isAdmin && <th>Delete</th>}
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <AttendanceRow
                  key={record._id}
                  record={record}
                  isAdmin={isAdmin}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                />
              ))}
            </tbody>
          </table>
        </>
      )}
    </main>
  )
}

export default AttendancePage
