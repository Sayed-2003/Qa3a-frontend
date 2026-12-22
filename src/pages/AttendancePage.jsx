import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  ClipboardCheck,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Grid2X2,
  UserRound,
  Download,
  BookOpen,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { PageHeader, Failure, Empty, Skeleton } from '../components/Workspace'
import api from '../services/api'
import { getTeachingDirectory } from '../services/classService'
import { loadPageData } from '../utils/requestControl'
import { formatDay } from '../utils/bookingTime'
import { context, download, peopleFor, prepare, range, statuses } from '../records/report'
import { Picker, Pager, SearchBox, Summary } from '../records/Controls'
import { Editor, Matrix, RecordsTable } from '../records/Views'
import '../styles/records.css'

const views = [
  ['session', 'Session view', CalendarDays],
  ['matrix', 'Attendance matrix', Grid2X2],
  ['student', 'Student view', UserRound],
]
const periods = {
  all: 'All dates',
  today: 'Today',
  week: 'This week',
  month: 'This month',
  custom: 'Custom range',
}
function Loading() {
  return (
    <div className="ar-loading" aria-label="Loading attendance" role="status">
      <Skeleton count={1} />
      <Skeleton count={4} />
      <Skeleton count={6} />
    </div>
  )
}
export default function AttendancePage({ user }) {
  const [classes, setClasses] = useState(null),
    [error, fail] = useState(''),
    [retry, reload] = useState(0)
  const [params, set] = useSearchParams()
  const key = 'attendance-class-' + user._id
  useEffect(
    () =>
      loadPageData(getTeachingDirectory, {
        onData: (data) => setClasses(data.map((c) => ({ ...c, id: c._id }))),
        setError: fail,
        fallback: 'Could not load your classes.',
      }),
    [retry],
  )
  let last
  try {
    last = sessionStorage.getItem(key)
  } catch {
    /* Optional preference */
  }
  const current = classes?.find((c) => c.id === (params.get('class') || last)) || classes?.[0]
  useEffect(() => {
    if (current) {
      try {
        sessionStorage.setItem(key, current.id)
      } catch {
        /* Optional preference */
      }
      if (params.get('class') !== current.id)
        set({ ...Object.fromEntries(params), class: current.id }, { replace: true })
    }
  }, [current, params, set, key])
  const course = current
  return (
    <main className="ar">
      <PageHeader
        title="Attendance Records"
        description="Review participation and correct attendance across your classes."
      >
        {course && (
          <div className="ar-actions">
            <Link className="btn" to={'/classes/' + course.id}>
              <BookOpen size={16} />
              View class
            </Link>
            <Link className="btn btn-primary" to={'/classes/' + course.id + '?tab=attendance'}>
              <ClipboardCheck size={18} />
              Take attendance
            </Link>
          </div>
        )}
      </PageHeader>
      {error ? (
        <Failure
          message={error}
          retry={() => {
            fail('')
            reload(retry + 1)
          }}
        />
      ) : !classes ? (
        <Loading />
      ) : (
        <>
          {!course ? (
            <Empty icon="records" title="No assigned classes">
              Assigned classes will appear here.
            </Empty>
          ) : (
            <Report key={course.id} course={course} classes={classes} params={params} set={set} />
          )}
        </>
      )}
    </main>
  )
}

function Report({ course, classes, params, set }) {
  const [data, store] = useState(null),
    [error, fail] = useState(''),
    [retry, reload] = useState(0),
    [record, edit] = useState(null)
  const nav = useRef(null)
  const [direction, slide] = useState(1)
  const path = '/classes/' + course.id + '/records'
  useEffect(
    () =>
      loadPageData(() => api.get(path).then((r) => r.data), {
        onData: store,
        setError: fail,
        fallback: 'Could not load attendance records.',
      }),
    [path, retry],
  )
  const all = useMemo(() => prepare(data?.sessions || []), [data])
  const people = useMemo(() => peopleFor({ students: data?.roster }, all), [data, all])
  const get = (k) => params.get(k) || ''
  const view = views.find(([key]) => key === get('view'))?.[0] || 'session'
  const period = Object.hasOwn(periods, get('period')) ? get('period') : 'all'
  const status = statuses.includes(get('status')) ? get('status') : 'all'
  const q = get('q')
  const [from, to] = range(period, get('from'), get('to'))
  const sessions = all.filter((s) => (!from || s.date >= from) && (!to || s.date <= to))
  const session = sessions.find((s) => s.id === get('session')) || sessions[0]
  const index = sessions.indexOf(session)
  const student = people.find((p) => p.id === get('student'))
  const byPerson = view === 'student',
    matrix = view === 'matrix'
  const selected = view === 'session' ? (session ? [session] : []) : sessions
  const entries = selected.flatMap((s) =>
    (byPerson ? [s.lookup.get(student?.id)].filter(Boolean) : s.rows).map((row) => ({ row, session: s })),
  )
  const matches = (r) => status === 'all' || r.status === status
  const search = (name) => byPerson || (name || '').toLowerCase().includes(q.trim().toLowerCase())
  const filtered = entries.filter(({ row }) => matches(row) && search(row.name))
  if (!byPerson) filtered.sort((a, b) => (a.row.name || '').localeCompare(b.row.name || ''))
  const hits = new Set(filtered.map((x) => x.row.student))
  const students = people.filter((p) => search(p.name) && (status === 'all' || hits.has(p.id)))
  const count = matrix ? students.length : filtered.length
  const size = [10, 25, 50].includes(+get('size')) ? +get('size') : 10
  const page = Math.max(0, Math.min(Math.floor(+get('page') || 0), Math.ceil(count / size) - 1))
  function switchSession(id) {
    slide(sessions.findIndex((s) => s.id === id) > index ? -1 : 1)
    change({ session: id })
  }
  function change(fields, replace = false) {
    if (record) return
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [k, v] of Object.entries(fields))
      if (v) next.set(k, v)
      else next.delete(k)
    set(next, { replace })
  }
  useEffect(() => {
    const bar = nav.current,
      active = bar?.querySelector('[aria-current]')
    if (active) bar.scrollLeft = active.offsetLeft - (bar.clientWidth - active.clientWidth) / 2
  }, [view, data])
  const selectStudent = (id) => change({ view: 'student', student: id })
  const clear = () => change({ status: '', q: '' })
  async function save(fields) {
    const { session: s, row: r } = record
    const { data: update } = await api.patch(path + '/' + s.id, {
      ...fields,
      student: r.student,
      version: s.version,
    })
    store((report) => ({
      ...report,
      sessions: report.sessions.map((item) =>
        item.id !== s.id
          ? item
          : {
              ...item,
              version: update.version,
              rows: item.rows.map((row) => (row.student === r.student ? { ...row, ...update } : row)),
            },
      ),
    }))
    edit(null)
    toast.success('Attendance updated')
  }
  const hasRange = from || to
  const summary = byPerson ? 'Recorded sessions' : matrix ? 'Recorded marks' : 'Recorded students'
  const selectStatus = (k) => change({ status: k === status || k === 'all' ? '' : k })
  const invalid = from && to && from > to
  return (
    <>
      <div className="ar-filters ar-box">
        <Picker
          label="Class"
          items={classes}
          current={course}
          choose={(id) =>
            set({
              class: id,
              view,
              period,
              ...(period === 'custom' ? { from: get('from'), to: get('to') } : {}),
            })
          }
        />
        <label>
          Reporting period
          <select
            value={period}
            onChange={(e) => change({ period: e.target.value, session: '', from: '', to: '' })}
          >
            {Object.entries(periods).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        {period === 'custom' && (
          <>
            <label>
              From
              <input
                type="date"
                value={from}
                onChange={(e) => change({ from: e.target.value, session: '' })}
              />
            </label>
            <label>
              To
              <input type="date" value={to} onChange={(e) => change({ to: e.target.value, session: '' })} />
            </label>
          </>
        )}
        {byPerson && !!people.length && (
          <Picker label="Student" current={student} items={people} choose={selectStudent} />
        )}
        {view === 'session' && session && (
          <div className="ar-session">
            <span className="ar-label">Session · Bahrain time</span>
            <div className="ar-actions">
              <button
                disabled={!sessions[index + 1]}
                aria-label="Previous session"
                onClick={() => switchSession(sessions[index + 1].id)}
              >
                <ChevronLeft size={18} />
              </button>
              <select
                aria-label="Change session"
                value={session.id}
                onChange={(e) => switchSession(e.target.value)}
              >
                {sessions.map((s, i) => (
                  <option key={s.id} value={s.id}>
                    {i === 0 ? 'Latest · ' : ''}
                    {formatDay(s.date)}
                  </option>
                ))}
              </select>
              <button
                disabled={!index}
                aria-label="Next session"
                onClick={() => switchSession(sessions[index - 1].id)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {error ? (
        <Failure
          message={error}
          retry={() => {
            fail('')
            reload(retry + 1)
          }}
        />
      ) : !data ? (
        <Loading />
      ) : (
        <>
          {course && !course.count && <p>No current enrollment. Saved attendance remains available.</p>}
          {sessions.length > 0 && (!byPerson || student) && (
            <Summary rows={entries.map((e) => e.row)} label={summary} status={status} select={selectStatus} />
          )}
          <div
            className="ar-tabs"
            ref={nav}
            aria-label="Attendance views"
            role="group"
            style={{ '--tab': views.findIndex(([k]) => k === view) }}
          >
            {views.map(([key, label, Icon]) => (
              <button
                key={key}
                aria-current={view === key ? 'page' : undefined}
                onClick={() => change({ view: key })}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
          {invalid ? (
            <p role="alert">Choose an end date on or after the start date.</p>
          ) : !sessions.length ? (
            <Empty
              icon="records"
              title={hasRange ? 'No sessions in this selection' : 'No attendance sessions yet'}
              action={
                hasRange && (
                  <button onClick={() => change({ period: '', from: '', to: '' })}>Show all dates</button>
                )
              }
            >
              Take attendance in My Classes to start a class history.
            </Empty>
          ) : byPerson && !student ? (
            <Empty icon="personal" title="Select a student">
              Search above to review an individual attendance history.
            </Empty>
          ) : (
            <section className="ar-box ar-results" key={view} style={{ '--ar-slide': direction * 7 + 'px' }}>
              <div className="ar-line">
                <div key={byPerson ? student.id : session.id} className="ar-heading">
                  <h2>{byPerson ? student.name : matrix ? 'Attendance matrix' : formatDay(session.date)}</h2>
                  <p>
                    {byPerson
                      ? course.code + ' · ' + entries.length + ' recorded sessions'
                      : matrix
                        ? sessions.length + ' sessions · Latest first'
                        : context(session)}
                  </p>
                </div>
                <button
                  className="ar-export"
                  disabled={!filtered.length}
                  onClick={() =>
                    download(
                      course,
                      view,
                      selected,
                      filtered,
                      students,
                      matches,
                      [periods[period], from, to].filter(Boolean).join(' · '),
                    )
                  }
                >
                  <Download size={16} />
                  Export CSV
                </button>
              </div>
              <div className="ar-toolbar">
                {!byPerson && <SearchBox value={q} onChange={(value) => change({ q: value }, true)} />}
                <select
                  aria-label="Filter status"
                  value={status}
                  onChange={(e) => change({ status: e.target.value })}
                >
                  <option value="all">All statuses</option>
                  {statuses.map((k) => (
                    <option key={k} value={k}>
                      {k[0].toUpperCase() + k.slice(1)}
                    </option>
                  ))}
                </select>

                <button disabled={!q && status === 'all'} onClick={clear}>
                  Clear filters
                </button>
                <span role="status">
                  {count} {matrix ? 'students' : 'records'}
                </span>
              </div>
              {!count ? (
                <Empty
                  icon="search"
                  title={
                    q && !byPerson
                      ? 'No matching students'
                      : !entries.length
                        ? 'No recorded marks'
                        : 'No records match your filters'
                  }
                >
                  Only saved marks are counted. A missing mark is never counted as an absence.
                </Empty>
              ) : (
                <>
                  {matrix ? (
                    <Matrix
                      sessions={sessions}
                      course={course}
                      people={students.slice(page * size, page * size + size)}
                      match={matches}
                      edit={edit}
                      selectStudent={selectStudent}
                    />
                  ) : (
                    <RecordsTable
                      key={byPerson ? student.id : session.id}
                      entries={filtered.slice(page * size, page * size + size)}
                      history={byPerson}
                      edit={edit}
                      selectStudent={selectStudent}
                    />
                  )}
                  <Pager page={page} size={size} count={count} change={change} />
                </>
              )}
            </section>
          )}
          {record && <Editor record={record} course={course} save={save} close={() => edit(null)} />}
        </>
      )}
    </>
  )
}
