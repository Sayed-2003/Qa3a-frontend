import { useEffect, useLayoutEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  MapPin,
  Users,
  Check,
  Minus,
  Monitor,
  Presentation,
  Projector,
  Snowflake,
  SquarePen,
} from 'lucide-react'
import { getClassroom } from '../services/classroomService'
import { loadPageData } from '../utils/requestControl'
import { directory } from '../utils/directory'
import { EQUIPMENT } from '../utils/equipment'
import { Failure, Skeleton, Status } from '../components/Workspace'
import RoomCover from '../components/RoomCover'
import AvailabilityCalendar from '../components/AvailabilityCalendar'

const icons = {
  projector: Projector,
  computers: Monitor,
  whiteboard: SquarePen,
  ac: Snowflake,
  smartBoard: Presentation,
}
export default function ClassroomDetailsPage({ user }) {
  const { id } = useParams()
  const [room, setRoom] = useState(() => directory.rooms.find((r) => r._id === id))
  const [error, setError] = useState('')
  const [retry, refresh] = useState(0)
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [id])
  useEffect(
    () =>
      loadPageData(() => getClassroom(id), {
        onData: setRoom,
        setError,
        fallback: 'Unable to load this classroom.',
      }),
    [id, retry],
  )
  return (
    <main className="room-detail">
      <Link className="room-back" state={{ directory: true }} to="/classrooms">
        Back to classrooms
      </Link>
      {error ? (
        <Failure message={error} retry={() => refresh(retry + 1)} />
      ) : room?._id !== id ? (
        <Skeleton type="detail" count={2} />
      ) : (
        <div className="room-columns">
          <section>
            <RoomCover room={room} detail />
            <div className="section-line">
              <h1>{room.name}</h1>
              <Status value={room.status} />
            </div>
            <div className="room-facts">
              <span>
                <MapPin />
                {room.building}
                {room.floor != null && ' · Floor ' + room.floor}
              </span>
              <span>
                <Users />
                {room.capacity} seats
              </span>
            </div>
            <p>{room.description}</p>
            {user?.role === 'admin' && (
              <div className="ad-actions">
                <Link to={'/admin/classrooms?edit=' + id}>Edit classroom</Link>
                <Link to={'/admin/classrooms/' + id + '/qr'}>View QR code</Link>
              </div>
            )}
            <h2>Equipment</h2>
            <ul className="facilities">
              {EQUIPMENT.map(({ key, label }) => {
                const Icon = icons[key],
                  available = room.equipment?.[key]
                return (
                  <li key={key}>
                    <Icon />
                    {label}
                    {available ? <Check aria-label="Included" /> : <Minus aria-label="Unavailable" />}
                  </li>
                )
              })}
            </ul>
          </section>
          <AvailabilityCalendar key={id} room={room} user={user} />
        </div>
      )}
    </main>
  )
}
