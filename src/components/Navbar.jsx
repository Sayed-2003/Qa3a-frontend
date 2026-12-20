import { useState, useEffect } from 'react'
import { Link, NavLink } from 'react-router'
import {
  House,
  School,
  LayoutDashboard,
  Bell,
  CalendarCheck,
  UserCheck,
  Video,
  ClipboardList,
  ShieldCheck,
  Building2,
  Users,
  ChartColumn,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { fetchMyNotifications } from '../services/notificationService'

function Navbar({ user, handleLogout }) {
  const [unreadCount, setUnreadCount] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!user) return

    async function getUnreadCount() {
      try {
        const response = await fetchMyNotifications()
        setUnreadCount(response.unreadCount)
      } catch {
        setUnreadCount(0)
      }
    }

    getUnreadCount()
    const interval = setInterval(getUnreadCount, 30000)
    window.addEventListener('notifications-changed', getUnreadCount)
    return () => {
      clearInterval(interval)
      window.removeEventListener('notifications-changed', getUnreadCount)
    }
  }, [user])

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <nav className={`${user ? 'sidebar' : 'topbar'}${menuOpen ? ' is-open' : ''}`}>
      <div className='nav-head'>
        <Link to='/' className='brand' onClick={closeMenu}>
          <span className='brand-mark'>Q</span>
          <span className='brand-name'>Qa3a</span>
        </Link>
        <button
          type='button'
          className='nav-toggle'
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div className='nav-links' onClick={closeMenu}>
        {user && <p className='nav-section'>Workspace</p>}
        <NavLink to='/' end><House size={18} />Homepage</NavLink>
        <NavLink to='/classrooms'><School size={18} />Classrooms</NavLink>
        {user
        ?
        (<>
          <NavLink to='/dashboard'><LayoutDashboard size={18} />Dashboard</NavLink>
          <NavLink to='/notifications'>
            <Bell size={18} />Notifications
            {unreadCount > 0 && <span className='nav-badge'>{unreadCount}</span>}
          </NavLink>
          {['student', 'instructor'].includes(user.role) && (
            <NavLink to='/my-bookings'><CalendarCheck size={18} />My Bookings</NavLink>
          )}
          {['student', 'instructor'].includes(user.role) && (
            <NavLink to='/attendance/me' end><UserCheck size={18} />My Attendance</NavLink>
          )}
          {['student', 'instructor'].includes(user.role) && (
            <NavLink to='/calls'><Video size={18} />Video Calls</NavLink>
          )}
          {['instructor', 'admin'].includes(user.role) && (
            <NavLink to='/attendance' end><ClipboardList size={18} />Attendance</NavLink>
          )}
          {user.role === 'admin' && (
            <>
              <p className='nav-section'>Admin</p>
              <NavLink to='/admin/bookings'><ShieldCheck size={18} />Booking Approvals</NavLink>
              <NavLink to='/admin/classrooms'><Building2 size={18} />Manage Classrooms</NavLink>
              <NavLink to='/admin/users'><Users size={18} />Manage Users</NavLink>
              <NavLink to='/admin/analytics'><ChartColumn size={18} />Analytics</NavLink>
            </>
          )}
        </>) :
        (<>
          <NavLink to='/sign-in' className='nav-cta-ghost'>Sign In</NavLink>
          <NavLink to='/sign-up' className='nav-cta'>Sign Up</NavLink>
        </>)}
      </div>

      {user && (
        <div className='nav-user'>
          <span className='nav-avatar'>{user.username?.charAt(0).toUpperCase()}</span>
          <div className='nav-user-text'>
            <strong>{user.username}</strong>
            <span>{user.role}</span>
          </div>
          <button type='button' className='nav-logout' onClick={handleLogout}>
            <LogOut size={16} />Sign Out
          </button>
        </div>
      )}
    </nav>
  )
}

export default Navbar
