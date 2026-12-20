import { Link } from 'react-router'
import { CalendarCheck, QrCode, ShieldCheck } from 'lucide-react'

const POINTS = [
  { icon: CalendarCheck, text: 'Real-time availability for every classroom' },
  { icon: ShieldCheck, text: 'Clear approval status for each request' },
  { icon: QrCode, text: 'Check in to class with a single scan' },
]

function AuthAside() {
  return (
    <aside className='auth-aside' aria-hidden='true'>
      <Link to='/' className='brand' tabIndex={-1}>
        <span className='brand-mark'>Q</span>
        <span className='brand-name'>Qa3a</span>
      </Link>

      <div className='auth-aside-body'>
        <h2>Your campus, <span>organised.</span></h2>
        <p>Find a room, book it in minutes and keep attendance in one tidy place.</p>
        <ul>
          {POINTS.map((onePoint) => (
            <li key={onePoint.text}>
              <span><onePoint.icon size={20} /></span>
              {onePoint.text}
            </li>
          ))}
        </ul>
      </div>

      <small>Qa3a Classroom Booking System</small>
    </aside>
  )
}

export default AuthAside
