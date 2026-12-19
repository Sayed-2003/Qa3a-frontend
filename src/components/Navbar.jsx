import { Link } from 'react-router'

function Navbar({ user, handleLogout }) {
  return (
    <nav>
      <Link to='/'>Homepage</Link>
      <Link to='/classrooms'>Classrooms</Link>
      {user 
      ? 
      (<>
        <Link to='/dashboard'>Dashboard</Link>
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
