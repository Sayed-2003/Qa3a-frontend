import Commands from '../admin/Commands'
import { getAllBookings } from '../services/bookingService'
import { refreshWhenVisible } from '../utils/requestControl'
import { actionable } from '../admin/data'
import { campusNow } from '../utils/campusTime'
import { useCampusMinute } from '../utils/useSchedule'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import {
  House,
  DoorOpen,
  LayoutDashboard,
  Bell,
  CalendarCheck,
  UserCheck,
  BookOpen,
  ClipboardList,
  ShieldCheck,
  Building2,
  Users,
  ChartColumn,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import Brand from './Brand'
import { Dialog } from './Workspace'

const adminGroups = [
  [
    'Overview',
    [
      ['/dashboard', LayoutDashboard, 'Dashboard'],
      ['/', House, 'Home'],
    ],
  ],
  [
    'Academic operations',
    [
      ['/admin/bookings', ShieldCheck, 'Booking Approvals'],
      ['/classrooms', DoorOpen, 'Classroom Directory'],
      ['/attendance', ClipboardList, 'Attendance Records'],
    ],
  ],
  [
    'Management',
    [
      ['/admin/classrooms', Building2, 'Manage Classrooms'],
      ['/admin/users', Users, 'Manage Users'],
      ['/admin/classes', BookOpen, 'Manage Classes'],
    ],
  ],
  ['Insights', [['/admin/analytics', ChartColumn, 'Analytics']]],
  ['Personal', [['/notifications', Bell, 'Notifications']]],
]
function Pending() {
  const [rows, set] = useState([])
  useCampusMinute()
  useEffect(() => {
    const poll = refreshWhenVisible(() => getAllBookings('pending'), {
      interval: 120000,
      onData: set,
      onError: () => set([]),
    })
    window.addEventListener('bookings-changed', poll.refresh)
    return () => {
      poll.stop()
      window.removeEventListener('bookings-changed', poll.refresh)
    }
  }, [])
  const now = +campusNow()
  const count = rows.filter((b) => actionable(b, now)).length
  return count ? <b>{count}</b> : null
}
function Links({ user, unreadCount, close }) {
  const { pathname } = useLocation()
  const list = useRef(null)
  const previous = useRef(unreadCount)
  const instructor = user.role === 'instructor'
  const admin = user.role === 'admin'
  const groups = admin
    ? adminGroups
    : [
        [
          'Workspace',
          [
            ['/', House, 'Home'],
            ['/dashboard', LayoutDashboard, 'Dashboard'],
          ],
        ],
        [
          'Classrooms',
          [
            user.role !== 'student' && ['/classrooms', DoorOpen, 'Classrooms'],
            instructor && ['/my-bookings', CalendarCheck, 'My Bookings'],
          ],
        ],
        [
          instructor ? 'Teaching' : 'Classes',
          [
            !admin && ['/classes', BookOpen, 'My Classes'],
            !admin && ['/attendance/me', UserCheck, 'My Attendance'],
            (instructor || admin) && ['/attendance', ClipboardList, 'Attendance Records'],
          ],
        ],
        ['Personal', [['/notifications', Bell, 'Notifications']]],
      ]
  useLayoutEffect(() => {
    const el = list.current
    function measure() {
      const link = el.querySelector('.active, .child-active')
      el.style.setProperty('--current-y', link ? link.offsetTop + 'px' : '-60px')
      el.style.setProperty('--current-visible', link ? 1 : 0)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [pathname])
  useEffect(() => {
    if (unreadCount > previous.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const bell = list.current.querySelector('[href="/notifications"] svg')
      bell?.classList.add('ring-once')
      bell?.addEventListener('animationend', () => bell.classList.remove('ring-once'), { once: true })
    }
    previous.current = unreadCount
  }, [unreadCount])

  return (
    <div ref={list} className="rail-links">
      {groups.map(
        ([title, items]) =>
          items.some(Boolean) && (
            <div key={title}>
              <div className="rail-label">{title}</div>
              {items.filter(Boolean).map(([href, Icon, label]) => (
                <NavLink
                  key={href}
                  to={href}
                  end={href === '/attendance' || href === '/'}
                  className={({ isActive }) =>
                    isActive
                      ? 'active'
                      : href === '/attendance' && pathname.startsWith('/attendance/session/')
                        ? 'child-active'
                        : ''
                  }
                  title={label}
                  aria-label={
                    label + (href === '/notifications' && unreadCount ? ', ' + unreadCount + ' unread' : '')
                  }
                  onClick={close}
                >
                  <Icon size={20} />
                  <span>{label}</span>
                  {href === '/admin/bookings' && <Pending />}
                  {href === '/notifications' && unreadCount > 0 && <b>{unreadCount}</b>}
                </NavLink>
              ))}
            </div>
          ),
      )}
    </div>
  )
}

export default function Navbar({ user, handleLogout, unreadCount }) {
  const [open, setOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const close = () => setOpen(false)
  const location = useLocation()
  useEffect(() => {
    const desktop = matchMedia('(min-width: 961px)')
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [])
  const menu = (
    <button
      type="button"
      className="nav-toggle"
      aria-label={open ? 'Close menu' : 'Open menu'}
      aria-expanded={open}
      onClick={() => setOpen(!open)}
    >
      {open ? <X /> : <Menu />}
    </button>
  )

  if (!user)
    return (
      <nav
        className={'topbar' + (open ? ' is-open' : '')}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close()
        }}
      >
        <div className="nav-head">
          <Brand onClick={close} />
          {menu}
        </div>
        <div className="nav-links" onClick={close}>
          <NavLink to="/">Home</NavLink>
          <NavLink to="/classrooms">Classrooms</NavLink>
          <Link to="/#how-it-works">How it works</Link>
          <NavLink to="/sign-in" className="nav-cta-ghost">
            Sign In
          </NavLink>
          <NavLink to="/sign-up" className="nav-cta">
            Sign Up
          </NavLink>
        </div>
      </nav>
    )

  const collapseLabel = compact ? 'Expand navigation' : 'Collapse navigation'
  const personal = (
    <footer className="rail-user">
      <span className="rail-avatar">{user.username?.charAt(0).toUpperCase()}</span>
      <div>
        <strong dir="auto">{user.username}</strong>
        <small>{user.role}</small>
      </div>
      <button
        type="button"
        aria-label="Sign out"
        title="Sign out"
        onClick={() => {
          close()
          handleLogout()
        }}
      >
        <LogOut size={19} />
      </button>
    </footer>
  )
  return (
    <nav className={'rail' + (compact ? ' compact' : '')} aria-label="Campus">
      <div className="rail-head">
        <Brand onClick={close} />
        {user.role === 'admin' && <Commands groups={adminGroups} />}
        <button
          className="collapse"
          onClick={() => setCompact(!compact)}
          type="button"
          aria-label={collapseLabel}
          title={collapseLabel}
        >
          {compact ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
        </button>
        {menu}
      </div>
      <Links user={user} unreadCount={unreadCount} close={close} />
      {personal}
      {open && (
        <Dialog key={location.key} title="Navigation" onClose={close} className="rail-drawer">
          <Links user={user} unreadCount={unreadCount} close={close} />
          {personal}
        </Dialog>
      )}
    </nav>
  )
}
