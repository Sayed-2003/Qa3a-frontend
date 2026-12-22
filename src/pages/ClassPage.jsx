import { useEffect, useState, useLayoutEffect, useRef } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { LayoutGrid, Megaphone, ClipboardCheck, Users, Video, PenLine } from 'lucide-react'
import { Failure, Skeleton } from '../components/Workspace'
import ClassCover, { Identity } from '../components/ClassCover'
import ClassAttendance, { Roster } from '../components/ClassAttendance'
import Announcements from '../components/Announcements'
import { directoryFor } from '../utils/classDirectory'
import '../styles/classes.css'
import api from '../services/api'
import VideoCallsPage from './VideoCallsPage'

function teacherDraft(memory, id, user) {
  return user.role === 'instructor' && memory.drafts.has(id)
}
const tabs = [
  ['overview', 'Overview', LayoutGrid],
  ['announcements', 'Announcements', Megaphone],
  ['attendance', 'Attendance', ClipboardCheck],
  ['students', 'Students', Users],
  ['live', 'Live classes', Video],
]
export default function ClassPage({ user }) {
  const { classId } = useParams()
  return <Workspace key={classId} user={user} id={classId} />
}
function Workspace({ user, id }) {
  const memory = directoryFor(user)
  const [course, setCourse] = useState(null),
    [error, setError] = useState(''),
    [attempt, retry] = useState(0)
  const [params, setParams] = useSearchParams()
  const [meeting, open] = useState(false),
    [writing, compose] = useState(() => teacherDraft(memory, id, user))
  const nav = useRef(null)
  const teacher = user.role === 'instructor'
  const available = tabs.filter(([key]) => teacher || !['attendance', 'students'].includes(key))
  const tab = available.find(([key]) => params.get('tab') === key)?.[0] || 'overview'
  const overview = tab === 'overview'
  const header = course || memory.cards?.find((c) => c._id === id)
  const path = '/classes/' + id
  useEffect(() => {
    let active = true
    api
      .get(path)
      .then(({ data }) => {
        if (active) setCourse(data)
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || 'Unable to open this class.')
      })
    return () => {
      active = false
    }
  }, [path, attempt])
  useLayoutEffect(() => {
    const bar = nav.current
    if (!bar) return
    const current = bar.querySelector('[aria-current]')
    function position() {
      bar.style.setProperty('--left', current.offsetLeft + 'px')
      bar.style.setProperty('--length', current.offsetWidth + 'px')
      bar.scrollLeft = current.offsetLeft - (bar.clientWidth - current.offsetWidth) / 2
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [tab, header, error])
  function change(key) {
    setParams(key === 'overview' ? {} : { tab: key })
    if (nav.current.getBoundingClientRect().top <= parseFloat(getComputedStyle(nav.current).top) + 1)
      nav.current.scrollIntoView({ behavior: 'instant' })
  }
  return (
    <main className="cx">
      <Link className="cx-back" data-class-id={id} to="/classes">
        My Classes
      </Link>
      {error ? (
        <Failure
          message={error}
          retry={() => {
            setError('')
            retry(attempt + 1)
          }}
        />
      ) : !header ? (
        <>
          <div className="cx-placeholder" />
          <Skeleton />
        </>
      ) : (
        <>
          <div className="cx-hero">
            <div className="cx-info">
              <span className="cx-code">{header.code}</span>
              <h1>{header.name}</h1>
              <Identity course={header} teacher={teacher} />
            </div>
            <ClassCover course={header} memory={memory} hero />
          </div>
          <nav ref={nav} className="cx-tabs" aria-label="Class sections">
            {available.map(([key, label, Icon]) => (
              <button key={key} aria-current={tab === key ? 'page' : undefined} onClick={() => change(key)}>
                <Icon size={17} />
                {label}
              </button>
            ))}
          </nav>
          {!course ? (
            <Skeleton />
          ) : (
            <>
              <div
                className={overview ? 'cx-overview' : ''}
                hidden={!overview && !['announcements', 'live'].includes(tab)}
              >
                <div hidden={!overview && tab !== 'announcements'}>
                  <Announcements
                    drafts={memory.drafts}
                    course={course}
                    teacher={teacher}
                    overview={overview}
                    writing={writing}
                    compose={compose}
                    showAll={() => change('announcements')}
                  />
                </div>
                <div className="cx-side" hidden={!overview && tab !== 'live'}>
                  {overview && teacher && (
                    <section className="cx-box cx-quick">
                      <h2>Quick actions</h2>
                      <button className="btn-primary" onClick={() => open(true)}>
                        <Video size={18} />
                        Start live class
                      </button>
                      <button onClick={() => change('attendance')}>
                        <ClipboardCheck size={18} />
                        Take attendance
                      </button>
                      <button
                        onClick={() => {
                          compose(true)
                          document
                            .getElementById('cx-compose')
                            ?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
                        }}
                      >
                        <PenLine size={18} />
                        New announcement
                      </button>
                    </section>
                  )}
                  <VideoCallsPage
                    teacher={teacher}
                    course={course}
                    compact={overview}
                    meeting={meeting}
                    open={open}
                  />
                </div>
              </div>
              {teacher && (
                <>
                  <div hidden={tab !== 'attendance'}>
                    <ClassAttendance course={course} />
                  </div>
                  <div hidden={tab !== 'students'}>
                    <Roster students={course.students} />
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </main>
  )
}
