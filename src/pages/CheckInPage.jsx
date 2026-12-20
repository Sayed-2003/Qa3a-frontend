import { useState } from 'react'
import { useSearchParams, Link } from 'react-router'
import toast from 'react-hot-toast'
import { createQrCheckIn } from '../services/attendanceService'

function CheckInPage() {
  const [searchParams] = useSearchParams()
  const [attendance, setAttendance] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const classroom = searchParams.get('classroom')
  const code = searchParams.get('code')

  async function handleCheckIn() {
    setLoading(true)
    setMessage('')
    try {
      const response = await createQrCheckIn({ classroom, code })
      setAttendance(response)
      toast.success('You are checked in.')
    } catch (err) {
      const message = err.response?.data?.message || 'Could not check you in'
      setMessage(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  if (!classroom || !code) {
    return (
      <div className='center-card'>
        <h1>Check In</h1>
        <p>Scan the QR code on the classroom door to check in.</p>
      </div>
    )
  }

  return (
    <div className='center-card'>
      <h1>Check In</h1>

      {attendance ? (
        <>
          <h2>You are checked in</h2>
          <p>Classroom: {attendance.classroom?.name}</p>
          <p>Time: {attendance.booking?.startTime} - {attendance.booking?.endTime}</p>
          {attendance.booking?.user?.role !== 'student' && (
            <p>Class: {attendance.booking?.purpose} with {attendance.booking?.user?.username}</p>
          )}
          <p>Status: {attendance.status}</p>
          <p>
            <Link to="/attendance/me">See My Attendance</Link>
          </p>
          {attendance.booking?._id && (
            <p>
              <Link to={`/class-chat/${attendance.booking._id}`}>Open Class Chat</Link>
            </p>
          )}
        </>
      ) : (
        <button onClick={handleCheckIn} disabled={loading}>
          {loading ? 'Checking in...' : 'Check in now'}
        </button>
      )}

      {message && <p>{message}</p>}
    </div>
  )
}

export default CheckInPage
