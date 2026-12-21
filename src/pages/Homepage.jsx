import { useEffect, useRef, useState } from 'react'
import { getMyBookings } from '../services/bookingService'
import { loadPageData } from '../utils/requestControl'
import { campusToday } from '../utils/campusTime'
import { Link, useLocation } from 'react-router'
import { ArrowRight, CalendarDays, CircleCheckBig, GraduationCap, ScanLine, Search } from 'lucide-react'

const adminSteps = [
  {
    Icon: Search,
    title: 'Manage classrooms',
    detail: 'Review equipment and room status.',
    to: '/admin/classrooms',
  },
  {
    Icon: CalendarDays,
    title: 'Check attendance',
    detail: 'View sessions and correct records.',
    to: '/attendance',
  },
  {
    Icon: CircleCheckBig,
    title: 'Explore analytics',
    detail: 'Compare bookings and occupancy.',
    to: '/admin/analytics',
  },
]
const steps = [
  {
    Icon: Search,
    title: 'Find a classroom',
    detail: 'Filter rooms by building, capacity, and the equipment you need.',
  },
  {
    Icon: CalendarDays,
    title: 'Choose a time',
    detail: 'Check the room’s schedule and select a free time in Bahrain.',
  },
  {
    Icon: CircleCheckBig,
    title: 'Submit your request',
    detail: 'Submit your request and track its approval in My Bookings.',
  },
]

export default function Homepage({ user }) {
  const isStudent = user?.role === 'student'
  const location = useLocation()
  const instructor = user?.role === 'instructor'
  const [next, setNext] = useState(null)
  const hero = useRef(null)
  const stepsRef = useRef(null)
  useEffect(() => {
    if (!instructor) return
    return loadPageData(getMyBookings, {
      onData: (data) =>
        setNext(data.upcoming.find((b) => b.status === 'approved' && b.date.slice(0, 10) === campusToday())),
      setError: () => setNext(null),
    })
  }, [instructor])

  useEffect(() => {
    const element = stepsRef.current
    if (!element || !window.IntersectionObserver) return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        element.classList.add('seen')
        observer.disconnect()
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [isStudent])
  useEffect(() => {
    const el = hero.current
    const img = el.querySelector('img')
    const fine = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
    function reset() {
      img.style.translate = ''
    }
    function move(event) {
      if (!fine.matches || event.pointerType === 'touch') return
      const rect = el.getBoundingClientRect()
      img.style.translate =
        ((event.clientX - rect.left) / rect.width - 0.5) * 12 +
        'px ' +
        ((event.clientY - rect.top) / rect.height - 0.5) * 12 +
        'px'
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', reset)
    fine.addEventListener('change', reset)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', reset)
      fine.removeEventListener('change', reset)
    }
  }, [])
  useEffect(() => {
    if (location.hash === '#how-it-works') document.getElementById('how-it-works')?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [location])

  return (
    <main className="campus">
      <section className="welcome">
        <div>
          {user?.role === 'admin' ? (
            <>
              <div className="campus-label">
                <GraduationCap size={21} />
                Administrator workspace
              </div>
              <h1>
                Campus <em>overview</em>
              </h1>
              <p>Review bookings, manage classrooms and follow today’s schedule.</p>
              <div className="campus-actions">
                <Link className="btn btn-primary" to="/dashboard">
                  Open dashboard <ArrowRight size={19} />
                </Link>
                <Link className="btn" to="/admin/bookings">
                  Review requests
                </Link>
              </div>
            </>
          ) : isStudent ? (
            <>
              <div className="campus-label">
                <GraduationCap size={21} /> Student workspace
              </div>
              <h1>
                Welcome, <em>{user.username}</em>
              </h1>
              <p>Scan the classroom QR code to check in, review your attendance, or join a video call.</p>
              <div className="campus-actions">
                <Link to="/attendance/me" className="btn btn-primary">
                  My Attendance <ArrowRight size={19} />
                </Link>
                <Link to="/classes" className="btn">
                  My Classes
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="campus-label">
                <GraduationCap size={21} />{' '}
                {instructor ? (
                  <>
                    Welcome, <bdi>{user.username}</bdi>
                  </>
                ) : (
                  'Campus room booking'
                )}
              </div>
              <h1>
                Find your room.
                <br />
                <em>Book your time.</em>
              </h1>
              <p>
                Explore classrooms, check live availability, and reserve a space for your next lecture,
                workshop, or study session.
              </p>
              <div className="campus-actions">
                <Link to="/classrooms" className="btn btn-primary">
                  Browse Classrooms <ArrowRight size={19} />
                </Link>
                {user ? (
                  <Link to="/my-bookings" className="btn">
                    My Bookings
                  </Link>
                ) : (
                  <Link to="/sign-in" className="btn">
                    Sign in
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
        <div ref={hero} className="campus-scene" aria-hidden="true">
          <img src="/classroom.webp" fetchPriority="high" alt="" />
          <span>
            <CalendarDays size={21} /> {isStudent ? 'My attendance' : 'Live availability'}
          </span>
          <span>
            <ScanLine size={21} /> QR check-in
          </span>
        </div>
      </section>
      {instructor && next && (
        <Link className="next-strip" to={'/attendance/session/' + next._id}>
          <CalendarDays size={21} />
          <strong>
            Today · {next.startTime} – {next.endTime}
          </strong>
          <span>
            {next.classroom?.name} · {next.purpose}
          </span>
          <ArrowRight size={18} />
        </Link>
      )}
      {!isStudent && (
        <section ref={stepsRef} id="how-it-works">
          <h2>{user?.role === 'admin' ? 'Academic operations' : 'How it works'}</h2>
          <ol>
            {(user?.role === 'admin' ? adminSteps : steps).map(({ Icon, title, detail, to }, index) => (
              <li key={title}>
                <div>
                  <Icon size={25} />
                  <span>0{index + 1}</span>
                </div>
                <h3>{to ? <Link to={to}>{title}</Link> : title}</h3>
                <p>{detail}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  )
}
