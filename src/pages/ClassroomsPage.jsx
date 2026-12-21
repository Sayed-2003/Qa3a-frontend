import { useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router'
import { ArrowUpRight, MapPin, Users } from 'lucide-react'
import { Empty, PageHeader, Skeleton, Failure } from '../components/Workspace'
import { directory } from '../utils/directory'
import { loadPageData } from '../utils/requestControl'
import ClassroomFilters from '../components/ClassroomFilters'
import RoomCover from '../components/RoomCover'
import { getClassrooms } from '../services/classroomService'
import { EQUIPMENT } from '../utils/equipment'

const empty = { search: '', building: '', minCapacity: '', status: '', equipment: {} }
export default function ClassroomsPage({ user }) {
  const location = useLocation()
  const pop = useNavigationType() === 'POP'
  const [restore] = useState(() => pop || location.state?.directory)
  const [rooms, setRooms] = useState(() => directory.rooms)
  const [filters, setFilters] = useState(() => (restore && directory.filters) || empty)
  const [loading, setLoading] = useState(!rooms.length)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const grid = useRef(null)
  const boxes = useRef(new Map())
  const query = useDeferredValue(filters.search.trim().toLowerCase())
  useLayoutEffect(() => {
    window.scrollTo({ top: restore ? directory.scroll : 0, behavior: 'instant' })
    return () => {
      directory.scroll = window.scrollY
    }
  }, [restore])
  useEffect(() => {
    directory.filters = filters
  }, [filters])
  useLayoutEffect(() => {
    const next = new Map()
    for (const card of grid.current?.children || []) {
      const x = card.offsetLeft,
        y = card.offsetTop
      const old = boxes.current.get(card.dataset.id)
      if (old && (old.x !== x || old.y !== y) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        card.animate?.(
          { translate: [old.x - x + 'px ' + (old.y - y) + 'px', '0 0'] },
          { duration: 240, easing: 'cubic-bezier(.2,0,0,1)' },
        )
      }
      next.set(card.dataset.id, { x, y })
    }
    boxes.current = next
  }, [rooms, filters, query])
  useEffect(
    () =>
      loadPageData(getClassrooms, {
        onData: (data) => {
          directory.rooms = data
          setRooms(data)
        },
        setLoading,
        setError,
        fallback: 'Unable to load classrooms.',
      }),
    [retry],
  )
  const visible = rooms.filter(
    (r) =>
      (r.name + ' ' + r.building).toLowerCase().includes(query) &&
      (!filters.building || r.building === filters.building) &&
      r.capacity >= Number(filters.minCapacity) &&
      (!filters.status || r.status === filters.status) &&
      EQUIPMENT.every((e) => !filters.equipment[e.key] || r.equipment?.[e.key]),
  )
  return (
    <main className="directory">
      <PageHeader
        title="Classrooms"
        description={
          user?.role === 'admin'
            ? 'Review room facilities and schedules.'
            : 'Explore campus spaces and check a room’s schedule before you book.'
        }
      >
        {user?.role === 'admin' && (
          <Link className="btn btn-primary" to="/admin/classrooms">
            Manage classrooms
          </Link>
        )}
      </PageHeader>
      <ClassroomFilters
        filters={filters}
        setFilters={setFilters}
        buildings={[...new Set(rooms.map((r) => r.building))].sort()}
        onReset={() => setFilters(empty)}
      >
        {!loading && !error && (
          <p className="results-count" role="status">
            <strong>{visible.length}</strong> of {rooms.length} classrooms
          </p>
        )}
      </ClassroomFilters>
      {error ? (
        <Failure
          message={error}
          retry={() => {
            setLoading(true)
            setError('')
            setRetry(retry + 1)
          }}
        />
      ) : loading ? (
        <Skeleton type="grid" count={6} />
      ) : !visible.length ? (
        <Empty
          icon="search"
          title="No matching classrooms"
          action={<button onClick={() => setFilters(empty)}>Clear filters</button>}
        >
          Try another building or reduce the minimum number of seats.
        </Empty>
      ) : (
        <ul className="classroom-grid" ref={grid}>
          {visible.map((room) => {
            const features = EQUIPMENT.filter((e) => room.equipment?.[e.key])
            return (
              <li className="classroom-card" key={room._id} data-id={room._id}>
                <RoomCover room={room} />
                <h2>
                  <Link state={{ directory: true }} to={'/classrooms/' + room._id}>
                    {room.name}
                    <ArrowUpRight size={20} />
                  </Link>
                </h2>
                <p>
                  <MapPin size={16} />
                  {room.building}
                  {room.floor != null && ' · Floor ' + room.floor}
                </p>
                <p>
                  <Users size={16} />
                  {room.capacity} seats
                </p>
                <div className="equipment-tags">
                  {features.slice(0, 3).map((e) => (
                    <span key={e.key}>{e.label}</span>
                  ))}
                  {features.length > 3 && (
                    <span
                      title={features
                        .slice(3)
                        .map((e) => e.label)
                        .join(', ')}
                    >
                      +{features.length - 3}
                    </span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
