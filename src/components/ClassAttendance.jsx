import { Link } from 'react-router'
import { useEffect, useState } from 'react'
import { Search, Check, Clock3, X, ClipboardCheck, Undo2, Users, MinusCircle } from 'lucide-react'
import { Avatar } from './ClassCover'
import api from '../services/api'
import toast from 'react-hot-toast'

const options = [
  ['present', 'Present', Check],
  ['late', 'Late', Clock3],
  ['absent', 'Absent', X],
]
const filters = [['all', 'Total', Users], ...options, ['unmarked', 'Unmarked', MinusCircle]]
function Student({ student }) {
  return (
    <span className="cx-person">
      <Avatar name={student.username} />
      {student.username}
    </span>
  )
}
function SearchStudents({ value, change }) {
  return (
    <div className="cx-search">
      <Search size={17} />
      <input
        aria-label="Search students"
        type="search"
        placeholder="Search students"
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </div>
  )
}
function find(students, query) {
  return students
    .filter((s) => s.username.toLowerCase().includes(query.toLowerCase().trim()))
    .sort((a, b) => a.username.localeCompare(b.username))
}
export function Roster({ students }) {
  const [query, search] = useState(''),
    [limit, setLimit] = useState(50)
  const list = find(students, query)
  return (
    <section className="cx-box">
      <div className="cx-line">
        <h2>Students · {students.length}</h2>
        <SearchStudents
          value={query}
          change={(s) => {
            search(s)
            setLimit(50)
          }}
        />
      </div>
      <div className="cx-roster">
        {list.slice(0, limit).map((student) => (
          <Student key={student._id} student={student} />
        ))}
      </div>
      {!list.length && <p>{students.length ? 'No matching students.' : 'No students enrolled yet.'}</p>}
      {list.length > limit && <button onClick={() => setLimit(limit + 50)}>Show more students</button>}
    </section>
  )
}
function readDraft(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key))
  } catch {
    return null
  }
}
export default function ClassAttendance({ course }) {
  const key = 'qa-attendance-' + course.instructor._id + '-' + course._id
  const [version,setVersion]=useState(null)
  const [date, setDate] = useState(''),
    [marks, setMarks] = useState({}),
    [original, setOriginal] = useState({})
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [saved, setSaved] = useState(''),
    [undo, setUndo] = useState(null)
  const [query, search] = useState(''),
    [filter, select] = useState('all')
  const [pending, setPending] = useState(() => !!readDraft(key))
  const path = '/classes/' + course._id + '/attendance'
  const students = course.students
  const dirty = students.some((s) => marks[s._id] !== original[s._id])
  const status = (s) => marks[s._id] || 'unmarked'
  const remaining = students.filter((s) => !marks[s._id]).length
  const list = find(students, query).filter((s) => filter === 'all' || status(s) === filter)
  useEffect(() => {
    if (!date) return
    try {
      if (dirty) sessionStorage.setItem(key, JSON.stringify({ date, marks, original }))
      else sessionStorage.removeItem(key)
    } catch {
      /* Keep the in-memory draft when storage is unavailable. */
    }
    if (!dirty) return
    function warn(e) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [date, dirty, key, marks, original])
  function clear() {
    try {
      sessionStorage.removeItem(key)
    } catch {
      /* Storage disabled */
    }
    setPending(false)
    setDate('')
    setMarks({})
    setOriginal({})
    setUndo(null)
    select('all')
    search('')
    fail('')
  }
  async function start() {
    if (busy) return
    setBusy(true)
    fail('')
    setSaved('')
    try {
      const { data } = await api.get(path)
      const base = Object.fromEntries(data.marks.map((m) => [m.student, m.status]))
      const draft = readDraft(key)
      const valid =
        draft && draft.date === data.date && students.every((s) => draft.original[s._id] === base[s._id])
      if (
        draft &&
        !valid &&
        !confirm(
          'The session or saved attendance has changed. Discard the older draft and load current marks?',
        )
      )
        return
      setOriginal(base)
      setMarks(valid ? draft.marks : base)
      setVersion(data.version)
      setDate(data.date)
    } catch (err) {
      fail(err.response?.data?.message || 'Unable to open attendance.')
    } finally {
      setBusy(false)
    }
  }
  async function save() {
    if (busy || remaining || !date || !dirty) return
    setBusy(true)
    fail('')
    try {
      await api.put(path, { date, version, marks: students.map(({ _id }) => ({ student: _id, status: marks[_id] })) })
      clear()
      setSaved('Attendance saved for ' + date)
      toast.success('Attendance saved')
    } catch (err) {
      fail(err.response?.data?.message || 'Unable to save attendance. Try again.')
    } finally {
      setBusy(false)
    }
  }
  function bulk() {
    if (
      !confirm('Mark all ' + remaining + ' remaining students present, including those outside this filter?')
    )
      return
    setUndo(marks)
    setMarks(Object.fromEntries(students.map((s) => [s._id, marks[s._id] || 'present'])))
  }
  return (
    <section className="cx-box cx-attendance">
      <div className="cx-line">
        <div>
          <h2>Attendance</h2>
            <Link to={'/attendance?class='+course._id}>View attendance records</Link>
          <p role="status">
            {!students.length
              ? 'No students enrolled yet.'
              : date ||
                saved ||
                (pending
                  ? 'An unsaved draft is available.'
                  : 'Open today’s attendance for ' + students.length + ' students.')}
          </p>
        </div>
        {!date && students.length > 0 && (
          <button className="btn-primary" disabled={busy} onClick={start}>
            <ClipboardCheck size={18} />
            {busy
              ? 'Opening…'
              : pending
                ? 'Resume attendance'
                : saved
                  ? 'Edit attendance'
                  : 'Start attendance'}
          </button>
        )}
        {date && remaining > 0 && (
          <button onClick={bulk} disabled={busy}>
            Mark remaining present ({remaining})
          </button>
        )}
        {date && undo && (
          <button
            disabled={busy}
            onClick={() => {
              setMarks(undo)
              setUndo(null)
            }}
          >
            <Undo2 size={16} />
            Undo bulk mark
          </button>
        )}
      </div>
      {!date && error && <p role="alert">{error}</p>}
      {date && (
        <>
          <div className="cx-summary" role="group" aria-label="Filter attendance">
            {filters.map(([key, label, Icon]) => {
              const n = key === 'all' ? students.length : students.filter((s) => status(s) === key).length
              return (
                <button
                  key={key}
                  className={key}
                  aria-label={(key === 'all' ? 'All students' : label) + ' ' + n}
                  aria-pressed={filter === key}
                  onClick={() => select(key)}
                >
                  <Icon size={17} />
                  {label}
                  <strong key={n}>{n}</strong>
                </button>
              )
            })}
          </div>
          <div className="cx-progress">
            <div style={{ width: ((students.length - remaining) * 100) / students.length + '%' }} />
          </div>
          <div className="cx-line">
            <span aria-live="polite">
              {students.length - remaining} of {students.length} marked · {list.length} shown
            </span>
            <SearchStudents value={query} change={search} />
          </div>
          <div key={filter} className="cx-rows">
            {!list.length && (
              <p>
                No matching students.{' '}
                <button
                  className="cx-link"
                  onClick={() => {
                    search('')
                    select('all')
                  }}
                >
                  Clear filters
                </button>
              </p>
            )}
            {list.map((s) => (
              <div key={s._id} className="cx-row">
                <Student student={s} />
                <div className="cx-status" role="radiogroup" aria-label={'Attendance for ' + s.username}>
                  {options.map(([value, label, Icon]) => (
                    <label key={value} className={value}>
                      <input
                        type="radio"
                        name={s._id}
                        value={value}
                        disabled={busy}
                        checked={marks[s._id] === value}
                        onChange={() => {
                          setMarks({ ...marks, [s._id]: value })
                          setUndo(null)
                        }}
                      />
                      <span>
                        <Icon size={15} />
                        {label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="cx-save">
            {error && <p role="alert">{error}</p>}
            <div className="cx-line">
              <span>
                {remaining} unmarked · {dirty ? 'Unsaved changes' : 'No changes'}
              </span>
              <div className="cx-actions">
                <button
                  disabled={busy}
                  onClick={() => {
                    if (!dirty || confirm('Discard unsaved attendance changes?')) clear()
                  }}
                >
                  {dirty ? 'Discard' : 'Cancel'}
                </button>
                <button className="btn-primary" disabled={busy || !!remaining || !dirty} onClick={save}>
                  {busy ? 'Saving…' : 'Save attendance'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
