import { useState, useEffect } from 'react'
import { Link } from 'react-router'
import { fetchMyNotifications } from '../services/notificationService'

function Navbar({ user, handleLogout }) {
  const [unreadCount, setUnreadCount] = useState(0)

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

  return (
    <nav>
      <Link to='/'>Homepage</Link>
      <Link to='/classrooms'>Classrooms</Link>
      {user 
      ? 
      (<>
        <Link to='/dashboard'>Dashboard</Link>
        <Link to='/notifications'>Notifications{unreadCount > 0 && ` (${unreadCount})`}</Link>
        {['student', 'instructor'].includes(user.role) && (
          <Link to='/my-bookings'>My Bookings</Link>
        )}
        {['student', 'instructor'].includes(user.role) && (
          <Link to='/attendance/me'>My Attendance</Link>
        )}
        {['student', 'instructor'].includes(user.role) && (
          <Link to='/calls'>Video Calls</Link>
        )}
        {['instructor', 'admin'].includes(user.role) && (
          <Link to='/attendance'>Attendance</Link>
        )}
        {user.role === 'admin' && (
          <>
            <Link to='/admin/bookings'>Booking Approvals</Link>
            <Link to='/admin/classrooms'>Manage Classrooms</Link>
            <Link to='/admin/users'>Manage Users</Link>
            <Link to='/admin/analytics'>Analytics</Link>
          </>
        )}
      <button onClick={handleLogout}>Sign Out</button>
      </>) : 
      (<>
        <Link to='/sign-up'>Sign Up</Link>
        <Link to='/sign-in'>Sign In</Link>
      </>)}
    </nav>
  )
}

export default Navbar
