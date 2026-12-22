import { Link } from 'react-router'
import { useEffect, useState, useLayoutEffect } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { Empty, Failure } from '../components/Workspace'
import ClassCover, { Identity } from '../components/ClassCover'
import { getMyClasses } from '../services/classService'
import { directoryFor, preview } from '../utils/classDirectory'
import { fetchActiveCalls } from '../services/callService'
import { CALL_REFRESH_MS, refreshWhenVisible } from '../utils/requestControl'
import '../styles/classes.css'

export default function MyClassesPage({ user }) {
  const memory = directoryFor(user)
  const [cards, setCards] = useState(memory.cards)
  const [query, search] = useState(memory.query)
  const [error, setError] = useState('')
  const [attempt, retry] = useState(0)
  const teacher = user.role === 'instructor'
  const [live, setLive] = useState(new Map())
  useEffect(
    () =>
      refreshWhenVisible(() => fetchActiveCalls(), {
        interval: CALL_REFRESH_MS,
        onData: (calls) => {
          const states = new Map()
          for (const call of calls)
            if (!states.has(call.classId) || call.participantsCount)
              states.set(call.classId, call.participantsCount ? 'Live' : 'Room open')
          setLive(states)
        },
        onError: () => setLive(new Map()),
      }).stop,
    [],
  )
  useLayoutEffect(() => {
    window.scrollTo({ top: memory.scroll, behavior: 'instant' })
    return () => memory.update({ scroll: window.scrollY })
  }, [memory])
  useEffect(() => {
    let active = true
    getMyClasses()
      .then((data) => {
        if (active) {
          memory.update({ cards: data.map(preview) })
          setCards(memory.cards)
        }
      })
      .catch((e) => {
        if (active) {
          memory.update({ cards: null })
          setError(e.response?.data?.message || 'Unable to load your classes.')
        }
      })
    return () => {
      active = false
    }
  }, [memory, attempt])
  const results = cards?.filter((c) =>
    [c.name, c.code, c.instructor.username].join(' ').toLowerCase().includes(query.toLowerCase().trim()),
  )
  return (
    <main className="cx">
      <div className="cx-line cx-directory">
        <div>
          <h1>My Classes {cards && !error && <span>{cards.length}</span>}</h1>
          <p>
            {teacher
              ? 'Manage your classes, share announcements and track attendance.'
              : 'Find your classes, read updates and join live sessions.'}
          </p>
        </div>
        {!!cards?.length && (
          <div className="cx-search">
            <Search size={18} />
            <input
              type="search"
              aria-label="Search classes"
              placeholder="Search classes"
              value={query}
              onChange={(e) => {
                memory.update({ query: e.target.value, scroll: 0 })
                search(e.target.value)
              }}
            />
          </div>
        )}
      </div>
      {error ? (
        <Failure
          message={error}
          retry={() => {
            setError('')
            retry(attempt + 1)
          }}
        />
      ) : !cards ? (
        <div className="cx-grid" role="status" aria-label="Loading classes">
          {[1, 2, 3].map((n) => (
            <div className="cx-placeholder" key={n} />
          ))}
        </div>
      ) : !cards.length ? (
        <Empty icon="records" title="No classes assigned">
          Your classes will appear here once assigned.
        </Empty>
      ) : !results.length ? (
        <Empty icon="search" title="No matching classes">
          Try a different name or code.
        </Empty>
      ) : (
        <div className="cx-grid">
          {results.map((course) => (
            <article
              key={course._id}
              className="cx-card"
              data-id={course._id}
              onTouchStart={(e) => {
                e.currentTarget.dataset.touch = e.touches[0].clientX + ',' + e.touches[0].clientY
              }}
              onTouchEnd={(e) => {
                const [x, y] = e.currentTarget.dataset.touch.split(',').map(Number),
                  finger = e.changedTouches[0],
                  dx = finger.clientX - x
                if (Math.abs(dx) > Math.max(45, Math.abs(finger.clientY - y)))
                  e.currentTarget
                    .querySelector(
                      dx > 0 ? '.cx-controls button:first-child' : '.cx-controls button:last-child',
                    )
                    ?.click()
              }}
            >
              <ClassCover course={course} memory={memory} />
              <span className="cx-code">{course.code}</span>
              {live.has(course._id) && <span className="cx-broadcast">{live.get(course._id)}</span>}
              <div className="cx-body">
                <h2>{course.name}</h2>
                <Identity course={course} teacher={teacher} />
                <Link aria-label={'Open class ' + course.name} to={'/classes/' + course._id}>
                  Open class <ArrowRight size={18} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
